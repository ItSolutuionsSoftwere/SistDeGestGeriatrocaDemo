import { Injectable, computed, signal } from '@angular/core';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, firebaseConfigured } from '../../firebase';
import { UsuarioSesion } from '../models/usuario.model';
import { Permiso, permisosPorRol } from '../permissions/permisos';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sesion = signal<UsuarioSesion | null>(null);
  private readonly cargando = signal(true);

  readonly usuario = this.sesion.asReadonly();
  readonly cargandoSesion = this.cargando.asReadonly();
  readonly isLoggedIn = computed(() => this.sesion() !== null);
  readonly residenciaId = computed(() => this.sesion()?.residenciaId ?? null);

  /** Se resuelve cuando Firebase terminó de restaurar (o descartar) la sesión. */
  readonly sesionLista: Promise<void>;

  constructor() {
    this.sesionLista = new Promise<void>((resolve) => {
      onAuthStateChanged(auth, async (user) => {
        try {
          this.sesion.set(user ? await this.perfilDe(user) : null);
        } catch {
          this.sesion.set(null);
        } finally {
          this.cargando.set(false);
          resolve();
        }
      });
    });
  }

  async login(usuario: string, password: string): Promise<void> {
    if (!firebaseConfigured) {
      throw new Error('Firebase no está configurado. Completá src/environments/environment.ts.');
    }

    try {
      const credencial = await signInWithEmailAndPassword(auth, usuario.trim(), password);
      await this.perfilDe(credencial.user);
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code ?? '';
      if (code.startsWith('auth/')) {
        throw new Error('Usuario o contraseña incorrectos.');
      }
      throw error;
    }
  }

  async logout(): Promise<void> {
    await signOut(auth);
    this.sesion.set(null);
  }

  tienePermiso(permiso: Permiso): boolean {
    return this.sesion()?.permisos.includes(permiso) ?? false;
  }

  private async perfilDe(user: User): Promise<UsuarioSesion> {
    // Los claims son la fuente de autoridad que validan también las reglas de Firestore.
    const token = await user.getIdTokenResult(true);
    const residenciaId = token.claims['residenciaId'] as string | undefined;
    const rol = (token.claims['rol'] as UsuarioSesion['rol']) ?? 'Administrativo';

    if (!residenciaId) {
      await signOut(auth);
      throw new Error('El usuario no tiene una residencia asignada. Contacte al administrador.');
    }

    const snap = await getDoc(doc(db, 'usuarios', user.uid));
    const nombre = snap.exists()
      ? String(snap.data()['nombre'] ?? user.email ?? '')
      : (user.email ?? '');

    const permisosClaim = token.claims['permisos'] as Permiso[] | undefined;

    return {
      uid: user.uid,
      nombre,
      email: user.email ?? '',
      residenciaId,
      rol,
      permisos: Array.isArray(permisosClaim) ? permisosClaim : permisosPorRol(rol),
    };
  }
}
