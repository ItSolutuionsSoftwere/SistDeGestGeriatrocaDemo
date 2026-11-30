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
import { httpsCallable } from 'firebase/functions';
import { auth, db, firebaseConfigured, functions } from '../../firebase';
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
      const ingreso = usuario.trim();
      // Firebase usa email internamente. Permite alias `Greriatrico.Admin.its` sin @.
      const identificadores = ingreso.includes('@')
        ? [ingreso]
        : [ingreso, `${ingreso}@geriatrico.test`, `${ingreso.toLowerCase()}@geriatrico.test`];
      for (const identificador of identificadores) {
        try {
          const credencial = await signInWithEmailAndPassword(auth, identificador, password);
          const sesion = await this.perfilDe(credencial.user);
          this.sesion.set(sesion);
          // La auditoría no debe demorar ni bloquear el ingreso (en Spark no hay Functions).
          void this.registrarAuditoriaSesion('inicio_sesion');
          return;
        } catch (error: unknown) {
          const code = (error as { code?: string })?.code ?? '';
          if (code.startsWith('auth/')) continue; // probar siguiente alias; no revelar qué existe
          throw error;
        }
      }
      throw new Error('Usuario o contraseña incorrectos.');
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code ?? '';
      if (code.startsWith('auth/')) {
        throw new Error('Usuario o contraseña incorrectos.');
      }
      throw error;
    }
  }

  async logout(): Promise<void> {
    await this.registrarAuditoriaSesion('cierre_sesion');
    await signOut(auth);
    this.sesion.set(null);
  }

  /**
   * Evento de sesión vía Cloud Function segura; `auditoria` no es escribible desde el cliente.
   *
   * La auditoría es complementaria: si Cloud Functions no está desplegada (plan Spark) o
   * falla la red, el inicio/cierre de sesión debe completarse igual. Nunca se propaga el error.
   */
  private async registrarAuditoriaSesion(accion: 'inicio_sesion' | 'cierre_sesion'): Promise<void> {
    if (!this.sesion()) return;
    try {
      await httpsCallable(functions, 'registrarAuditoria')({ accion });
    } catch {
      // Sin Functions (Spark) la sesión sigue siendo válida; la auditoría queda pendiente.
    }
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
        usuario: String(token.claims['usuario'] ?? ''),
        claims: token.claims,
      });
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  }
}
