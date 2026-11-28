import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import {
  ConfiguracionDesarrollo,
  DatosHoraDesarrollo,
  RegistroHoraDesarrollo,
  esDuplicado,
} from './hora-desarrollo.model';

const COLECCION = 'horasDesarrollo';
const CONFIGURACION = 'configuracionDesarrollo';

function horaActual(): string {
  return new Date().toTimeString().slice(0, 5);
}

@Injectable({ providedIn: 'root' })
export class HorasDesarrolloService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get usuario(): string {
    return this.auth.usuario()?.nombre ?? this.auth.usuario()?.email ?? '';
  }

  private asegurarAcceso(): void {
    if (!this.auth.esPersonalITs()) {
      throw new Error('El registro de horas es de uso exclusivo de IT Solutions.');
    }
  }

  async listar(): Promise<RegistroHoraDesarrollo[]> {
    this.asegurarAcceso();
    const snap = await getDocs(collection(db, COLECCION));
    const registros = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as RegistroHoraDesarrollo)
      .filter((r) => r.residenciaId === this.residenciaId);
    return registros.sort((a, b) =>
      b.fecha.localeCompare(a.fecha) || b.createdAt.localeCompare(a.createdAt));
  }

  async obtenerEnCurso(): Promise<RegistroHoraDesarrollo | null> {
    const registros = await this.listar();
    return registros.find((r) =>
      r.estado === 'En curso'
      && !r.cargaHistorica
      && (r.cronometroInicioMs || r.cronometroAcumuladoMs)
    ) ?? null;
  }

  async crear(datos: DatosHoraDesarrollo): Promise<void> {
    this.asegurarAcceso();
    const registros = await this.listar();
    if (esDuplicado(registros, datos)) {
      throw new Error('Ya existe un registro idéntico. Revisalo antes de volver a cargarlo.');
    }
    await addDoc(collection(db, COLECCION), {
      ...datos,
      residenciaId: this.residenciaId,
      estado: 'Finalizado',
      cargaHistorica: false,
      autorUid: this.auth.usuario()?.uid ?? '',
      autorNombre: this.usuario,
      createdAt: new Date().toISOString(),
    });
  }

  async actualizar(
    id: string,
    datos: DatosHoraDesarrollo,
    finalizar = false
  ): Promise<void> {
    this.asegurarAcceso();
    const referencia = doc(db, COLECCION, id);
    const snap = await getDoc(referencia);
    if (!snap.exists()) throw new Error('No se encontró el registro.');
    confirmarResidencia(snap.data(), this.residenciaId, 'El registro');

    const registros = await this.listar();
    if (esDuplicado(registros, datos, id)) {
      throw new Error('Ya existe un registro idéntico. Revisalo antes de guardar.');
    }

    const anterior = snap.data() as RegistroHoraDesarrollo;
    const cambios: Record<string, unknown> = {
      ...datos,
      updatedAt: new Date().toISOString(),
      updatedBy: this.auth.usuario()?.uid ?? '',
    };
    if (finalizar) cambios['estado'] = 'Finalizado';
    if (anterior.cargaHistorica && finalizar) {
      cambios['cargaHistorica'] = true;
      cambios['observaciones'] = datos.observaciones
        || 'Carga histórica inicial completada manualmente.';
    }
    await updateDoc(referencia, cambios);
  }

  async eliminar(id: string): Promise<void> {
    this.asegurarAcceso();
    const referencia = doc(db, COLECCION, id);
    const snap = await getDoc(referencia);
    if (!snap.exists()) throw new Error('No se encontró el registro.');
    confirmarResidencia(snap.data(), this.residenciaId, 'El registro');
    await deleteDoc(referencia);
  }

  async iniciarCronometro(datos: DatosHoraDesarrollo): Promise<RegistroHoraDesarrollo> {
    this.asegurarAcceso();
    const referencia = doc(collection(db, COLECCION));
    const centinela = doc(db, CONFIGURACION, 'cronometro');
    const registro: Omit<RegistroHoraDesarrollo, 'id'> = {
      ...datos,
      residenciaId: this.residenciaId,
      estado: 'En curso',
      cargaHistorica: false,
      autorUid: this.auth.usuario()?.uid ?? '',
      autorNombre: this.usuario,
      createdAt: new Date().toISOString(),
      cronometroInicioMs: Date.now(),
      cronometroAcumuladoMs: 0,
      cronometroPausado: false,
    };

    await runTransaction(db, async (tx) => {
      const snapCentinela = await tx.get(centinela);
      const idActivo = String(snapCentinela.data()?.['registroId'] ?? '');
      if (idActivo) {
        const activo = await tx.get(doc(db, COLECCION, idActivo));
        if (activo.exists() && activo.data()?.['estado'] === 'En curso') {
          throw new Error('Ya hay una tarea en curso. Pausala o finalizala antes de iniciar otra.');
        }
      }
      tx.set(referencia, registro);
      tx.set(centinela, { registroId: referencia.id, updatedAt: new Date().toISOString() }, { merge: true });
    });
    return { id: referencia.id, ...registro };
  }

  private async transaccionCronometro<T>(
    id: string,
    operacion: (actual: RegistroHoraDesarrollo) => { cambios: Record<string, unknown>; resultado: T },
    limpiarCentinela = false
  ): Promise<T> {
    this.asegurarAcceso();
    const referencia = doc(db, COLECCION, id);
    return runTransaction(db, async (tx) => {
      const snap = await tx.get(referencia);
      if (!snap.exists()) throw new Error('No se encontró el registro.');
      const actual = snap.data() as RegistroHoraDesarrollo;
      if (actual.estado !== 'En curso' || actual.cargaHistorica) {
        throw new Error('La tarea ya no está en curso. Recargá el historial.');
      }
      confirmarResidencia(actual, this.residenciaId, 'El registro');
      const { cambios, resultado } = operacion(actual);
      tx.update(referencia, { ...cambios, updatedAt: new Date().toISOString() });
      if (limpiarCentinela) {
        tx.set(doc(db, CONFIGURACION, 'cronometro'), {
          registroId: '',
          updatedAt: new Date().toISOString(),
        }, { merge: true });
      }
      return resultado;
    });
  }

  async pausarCronometro(registro: RegistroHoraDesarrollo): Promise<void> {
    await this.transaccionCronometro(registro.id, (actual) => {
      const transcurrido = actual.cronometroInicioMs && !actual.cronometroPausado
        ? Date.now() - actual.cronometroInicioMs
        : 0;
      return {
        cambios: {
          cronometroAcumuladoMs: Math.max(0, (actual.cronometroAcumuladoMs ?? 0) + transcurrido),
          cronometroInicioMs: 0,
          cronometroPausado: true,
        },
        resultado: undefined,
      };
    });
  }

  async reanudarCronometro(registro: RegistroHoraDesarrollo): Promise<void> {
    await this.transaccionCronometro(registro.id, () => ({
      cambios: { cronometroInicioMs: Date.now(), cronometroPausado: false },
      resultado: undefined,
    }));
  }

  /** Guarda el tiempo acumulado y devuelve el registro para revisar/corregir antes de cerrar. */
  async finalizarCronometro(registro: RegistroHoraDesarrollo): Promise<RegistroHoraDesarrollo> {
    return this.transaccionCronometro(registro.id, (actual) => {
      const transcurrido = actual.cronometroInicioMs && !actual.cronometroPausado
        ? Date.now() - actual.cronometroInicioMs
        : 0;
      const totalMs = Math.max(0, (actual.cronometroAcumuladoMs ?? 0) + transcurrido);
      const minutosTotales = Math.floor(totalMs / 60000);
      const cambios = {
        estado: 'Finalizado',
        horaFin: horaActual(),
        horas: Math.floor(minutosTotales / 60),
        minutos: minutosTotales % 60,
        cronometroInicioMs: 0,
        cronometroAcumuladoMs: 0,
        cronometroPausado: false,
      };
      return { cambios, resultado: { ...actual, ...cambios } as RegistroHoraDesarrollo };
    }, true);
  }

  async obtenerValorHora(): Promise<ConfiguracionDesarrollo> {
    this.asegurarAcceso();
    const snap = await getDoc(doc(db, CONFIGURACION, 'referencia'));
    const datos = snap.data();
    const guardado = Number(datos?.['valorHora'] ?? 40000);
    return {
      valorHora: Number.isFinite(guardado) && guardado > 0 ? guardado : 40000,
      moneda: String(datos?.['moneda'] ?? 'ARS'),
      updatedAt: String(datos?.['updatedAt'] ?? ''),
    };
  }

  async guardarValorHora(valorHora: number): Promise<void> {
    this.asegurarAcceso();
    if (!Number.isFinite(valorHora) || valorHora <= 0) {
      throw new Error('El valor de referencia debe ser un número mayor que cero.');
    }
    await setDoc(doc(db, CONFIGURACION, 'referencia'), {
      valorHora,
      moneda: 'ARS',
      updatedAt: new Date().toISOString(),
      updatedBy: this.auth.usuario()?.uid ?? '',
    }, { merge: true });
  }
}
