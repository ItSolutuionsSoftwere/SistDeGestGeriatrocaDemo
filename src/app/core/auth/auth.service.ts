import { Injectable, computed, signal } from '@angular/core';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, firebaseConfigured } from '../../firebase';
import { UsuarioSesion } from '../models/usuario.model';
import { Permiso } from '../permissions/permisos';
import { sesionDesdeClaims } from './validar-claims';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly sesion = signal<UsuarioSesion | null>(null);
  private readonly cargando = signal(true);

  readonly usuario = this.sesion.asReadonly();
  readonly cargandoSesion = this.cargando.asReadonly();
  readonly isLoggedIn = computed(() => this.sesion() !== null);
  readonly residenciaId = computed(() => this.sesion()?.residenciaId ?? null);
  readonly esPersonalITs = computed(() => this.sesion()?.itSolutions === true);
  readonly esDesarrollador = computed(() => this.sesion()?.desarrollador === true);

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

  async login(usuario: string, password: string, recordar = false): Promise<void> {
    if (!firebaseConfigured) {
      throw new Error('Firebase no está configurado. Completá src/environments/environment.ts.');
    }

    try {
      await setPersistence(auth, recordar ? browserLocalPersistence : browserSessionPersistence);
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

  /** Recuperación de acceso con el proveedor de correo/contraseña de Firebase. */
  async recuperarAcceso(correo: string): Promise<void> {
    if (!firebaseConfigured) {
      throw new Error('Firebase no está configurado. Completá src/environments/environment.ts.');
    }
    if (!correo.trim()) {
      throw new Error('Ingresá el correo con el que fuiste dado de alta.');
    }
    try {
      await sendPasswordResetEmail(auth, correo.trim());
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code ?? '';
      if (code.startsWith('auth/')) {
        throw new Error('No se pudo enviar el correo. Verificá la dirección e intentá de nuevo.');
      }
      throw error;
    }
  }

  tienePermiso(permiso: Permiso): boolean {
    return this.sesion()?.permisos.includes(permiso) ?? false;
  }

  private async perfilDe(user: User): Promise<UsuarioSesion> {
    // Los claims son la fuente de autoridad que validan también las reglas de Firestore.
    const token = await user.getIdTokenResult(true);

    // El documento de perfil solo aporta el nombre: un fallo de red no debe cerrar la sesión
    // cuando los claims son válidos.
    let nombre = user.email ?? '';
    try {
      const snap = await getDoc(doc(db, 'usuarios', user.uid));
      if (snap.exists()) nombre = String(snap.data()['nombre'] ?? nombre);
    } catch {
      // El nombre visible se completa con el email; la autoridad siguen siendo los claims.
    }

    try {
      return sesionDesdeClaims({
        uid: user.uid,
        email: user.email ?? '',
        nombre,
        claims: token.claims,
      });
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }
}
