import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
    const enCurso = await this.obtenerEnCurso();
    if (enCurso) throw new Error('Ya hay una tarea en curso. Pausala o finalizala antes de iniciar otra.');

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
    const referencia = await addDoc(collection(db, COLECCION), registro);
    return { id: referencia.id, ...registro };
  }

  async pausarCronometro(registro: RegistroHoraDesarrollo): Promise<void> {
    this.asegurarAcceso();
    const acumulado = registro.cronometroAcumuladoMs ?? 0;
    const transcurrido = registro.cronometroInicioMs && !registro.cronometroPausado
      ? Date.now() - registro.cronometroInicioMs
      : 0;
    await updateDoc(doc(db, COLECCION, registro.id), {
      cronometroAcumuladoMs: acumulado + transcurrido,
      cronometroInicioMs: 0,
      cronometroPausado: true,
      updatedAt: new Date().toISOString(),
    });
  }

  async reanudarCronometro(registro: RegistroHoraDesarrollo): Promise<void> {
    this.asegurarAcceso();
    await updateDoc(doc(db, COLECCION, registro.id), {
      cronometroInicioMs: Date.now(),
      cronometroPausado: false,
      updatedAt: new Date().toISOString(),
    });
  }

  /** Guarda el tiempo acumulado y devuelve el registro para revisar/corregir antes de cerrar. */
  async finalizarCronometro(registro: RegistroHoraDesarrollo): Promise<RegistroHoraDesarrollo> {
    this.asegurarAcceso();
    if (registro.cargaHistorica) {
      throw new Error('La carga histórica se completa editando la hora de finalización.');
    }
    const acumulado = registro.cronometroAcumuladoMs ?? 0;
    const transcurrido = registro.cronometroInicioMs && !registro.cronometroPausado
      ? Date.now() - registro.cronometroInicioMs
      : 0;
    const totalMs = acumulado + transcurrido;
    const minutosTotales = Math.floor(totalMs / 60000);
    const cambios = {
      estado: 'Finalizado' as const,
      horaFin: horaActual(),
      horas: Math.floor(minutosTotales / 60),
      minutos: minutosTotales % 60,
      cronometroInicioMs: 0,
      cronometroAcumuladoMs: 0,
      cronometroPausado: false,
      updatedAt: new Date().toISOString(),
    };
    await updateDoc(doc(db, COLECCION, registro.id), cambios);
    return { ...registro, ...cambios };
  }

  async obtenerValorHora(): Promise<ConfiguracionDesarrollo> {
    this.asegurarAcceso();
    const snap = await getDoc(doc(db, CONFIGURACION, 'referencia'));
    const datos = snap.data();
    return {
      valorHora: Number(datos?.['valorHora'] ?? 40000),
      moneda: String(datos?.['moneda'] ?? 'ARS'),
      updatedAt: String(datos?.['updatedAt'] ?? ''),
    };
  }

  async guardarValorHora(valorHora: number): Promise<void> {
    this.asegurarAcceso();
    await setDoc(doc(db, CONFIGURACION, 'referencia'), {
      valorHora,
      moneda: 'ARS',
      updatedAt: new Date().toISOString(),
      updatedBy: this.auth.usuario()?.uid ?? '',
    }, { merge: true });
  }
}
