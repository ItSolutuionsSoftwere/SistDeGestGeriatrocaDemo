import { Injectable, computed, inject, signal } from '@angular/core';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../../firebase';
import { normalizarErrorFuncion } from '../firebase-errores';
import { AuthService } from '../auth/auth.service';
import {
  LICENCIA_DEMO,
  LICENCIA_FINAL,
  Licencia,
  aMillis,
  demoVencida,
  diasRestantes,
} from './licencia.model';

/** La licencia vive en Firestore; nunca se decide desde localStorage ni desde la UI. */
@Injectable({ providedIn: 'root' })
export class LicenciaService {
  private readonly auth = inject(AuthService);
  private readonly licenciaSignal = signal<Licencia>({ ...LICENCIA_FINAL });

  readonly licencia = this.licenciaSignal.asReadonly();
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly esFinal = computed(() => this.licencia().modalidad === 'final');
  readonly vencida = computed(() => demoVencida(this.licencia()));
  readonly diasRestantes = computed(() => diasRestantes(this.licencia()));

  async cargar(): Promise<void> {
    await this.auth.sesionLista;
    const residenciaId = this.auth.residenciaId();
    if (!residenciaId) {
      this.cargando.set(false);
      return;
    }
    this.cargando.set(true);
    try {
      const snap = await getDoc(doc(db, 'licencias', residenciaId));
      const datos = snap.data();
      this.licenciaSignal.set(datos ? this.desdeFirestore(residenciaId, datos) : { ...LICENCIA_FINAL, residenciaId });
    } catch {
      // El estado mostrado es solo informativo: las reglas de Firestore validan la licencia
      // en cada escritura, así que un fallo de lectura no habilita nada por sí mismo.
      this.error.set('No se pudo leer el estado de la licencia. Verificá la conexión y recargá.');
    } finally {
      this.cargando.set(false);
    }
  }

  /** IT Solutions inicia o renueva el período demo; no modifica ningún dato del cliente. */
  async iniciarDemo(dias: number): Promise<void> {
    if (!this.auth.esPersonalITs()) {
      throw new Error('Solo IT Solutions puede gestionar la licencia.');
    }
    const residenciaId = this.auth.residenciaId();
    if (!residenciaId) throw new Error('No hay una residencia asociada a la sesión.');
    if (!Number.isFinite(dias) || dias < 1 || dias > 365) {
      throw new Error('Ingresá una duración entre 1 y 365 días.');
    }
    const desde = new Date();
    const hasta = new Date(desde.getTime() + dias * 86400000);
    await setDoc(doc(db, 'licencias', residenciaId), {
      residenciaId,
      modalidad: 'demo',
      demoDesde: Timestamp.fromDate(desde),
      demoHasta: Timestamp.fromDate(hasta),
      activadaEn: null,
      activadaPor: this.auth.usuario()?.uid ?? '',
      credencialUsuario: '',
      updatedAt: Timestamp.fromDate(new Date()),
    }, { merge: true });
    await this.cargar();
  }

  /** IT Solutions crea una credencial de activación; la contraseña se hashea en la función. */
  async crearCredencial(usuario: string, password: string, residenciaId: string): Promise<void> {
    if (!this.auth.esPersonalITs()) {
      throw new Error('Solo IT Solutions puede crear credenciales de activación.');
    }
    try {
      const callable = httpsCallable(functions, 'crearCredencialLicencia');
      await callable({ usuario, password, residenciaId });
    } catch (error) {
      throw normalizarErrorFuncion(error, 'Creación de credencial de licencia');
    }
  }

  /** El administrador del cliente activa la versión final sin perder sus datos. */
  async activarFinal(usuario: string, password: string): Promise<void> {
    try {
      const callable = httpsCallable(functions, 'activarLicencia');
      await callable({ usuario, password });
    } catch (error) {
      throw normalizarErrorFuncion(error, 'Activación de licencia');
    }
    await this.cargar();
  }

  private desdeFirestore(residenciaId: string, datos: Record<string, unknown>): Licencia {
    return {
      residenciaId: String(datos['residenciaId'] ?? residenciaId),
      modalidad: datos['modalidad'] === 'demo' ? 'demo' : 'final',
      demoDesde: aMillis(datos['demoDesde']),
      demoHasta: aMillis(datos['demoHasta']),
      activadaEn: aMillis(datos['activadaEn']),
      activadaPor: String(datos['activadaPor'] ?? ''),
      credencialUsuario: String(datos['credencialUsuario'] ?? ''),
    };
  }
}
