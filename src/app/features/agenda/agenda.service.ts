import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import {
  Actividad,
  DatosActividad,
  EscaladoAlerta,
  estadoPorFecha,
} from './actividad.model';

export type CambiosActividad = Partial<Pick<
  Actividad,
  | 'titulo' | 'tipo' | 'fecha' | 'hora' | 'descripcion'
  | 'residenteId' | 'residenteNombre' | 'responsableUid' | 'responsableNombre'
  | 'diasAnticipacion' | 'estadoAlerta'
>>;

const ROLES_ESCALADO: readonly (readonly string[])[] = [
  ['Administrador'],
  ['Administrador', 'Profesional'],
];

@Injectable({ providedIn: 'root' })
export class AgendaService {
  private readonly auth = inject(AuthService);
  private readonly notificaciones = inject(NotificacionesService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get autor(): { uid: string; nombre: string } {
    return {
      uid: this.auth.usuario()?.uid ?? '',
      nombre: this.auth.usuario()?.nombre || this.auth.usuario()?.email || '',
    };
  }

  nuevoId(): string {
    return doc(collection(db, 'actividadesAgenda')).id;
  }

  async listar(): Promise<Actividad[]> {
    const q = query(collection(db, 'actividadesAgenda'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Actividad);
    return items.sort((a, b) =>
      `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`));
  }

  async crear(datos: DatosActividad, id: string): Promise<void> {
    const { uid, nombre } = this.autor;
    await setDoc(doc(db, 'actividadesAgenda', id), {
      ...datos,
      residenciaId: this.residenciaId,
      estadoAlerta: estadoPorFecha(datos.fecha, datos.diasAnticipacion),
      escaladoNivel: 0,
      historialEscalado: [],
      completadaEn: '',
      completadaPor: '',
      completadaPorNombre: '',
      observacionesFinalizacion: '',
      autorUid: uid,
      autorNombre: nombre,
      createdAt: new Date().toISOString(),
      updatedAt: '',
      updatedBy: '',
    });
  }

  async actualizar(id: string, cambios: CambiosActividad): Promise<void> {
    const referencia = doc(db, 'actividadesAgenda', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La actividad');
    const { uid } = this.autor;
    await updateDoc(referencia, {
      ...cambios,
      updatedAt: new Date().toISOString(),
      updatedBy: uid,
    });
  }

  async completar(id: string, observaciones: string): Promise<void> {
    const referencia = doc(db, 'actividadesAgenda', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La actividad');
    const { uid, nombre } = this.autor;
    await updateDoc(referencia, {
      estadoAlerta: 'Completada',
      completadaEn: new Date().toISOString(),
      completadaPor: uid,
      completadaPorNombre: nombre,
      observacionesFinalizacion: observaciones.trim(),
      updatedAt: new Date().toISOString(),
      updatedBy: uid,
    });
  }

  async reactivar(id: string): Promise<void> {
    const referencia = doc(db, 'actividadesAgenda', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La actividad');
    const datos = snap.data() ?? {};
    const { uid } = this.autor;
    await updateDoc(referencia, {
      estadoAlerta: estadoPorFecha(String(datos['fecha'] ?? ''), Number(datos['diasAnticipacion'] ?? 0)),
      completadaEn: '',
      completadaPor: '',
      completadaPorNombre: '',
      observacionesFinalizacion: '',
      updatedAt: new Date().toISOString(),
      updatedBy: uid,
    });
  }

  async marcarUrgente(id: string): Promise<void> {
    await this.actualizar(id, { estadoAlerta: 'Urgente' });
  }

  /** Escalado máximo de dos niveles. Nunca completa automáticamente la alerta. */
  async escalar(id: string, motivo: string): Promise<void> {
    const referencia = doc(db, 'actividadesAgenda', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La actividad');
    const datos = snap.data() ?? {};
    if (datos['estadoAlerta'] === 'Completada') {
      throw new Error('No se puede escalar una alerta completada.');
    }
    const nivel = Number(datos['escaladoNivel'] ?? 0) + 1;
    if (nivel > ROLES_ESCALADO.length) {
      throw new Error('La alerta ya alcanzó el nivel máximo de escalamiento.');
    }
    const { uid, nombre } = this.autor;
    const destinatarios = [...ROLES_ESCALADO[nivel - 1]];
    const entrada: EscaladoAlerta = {
      nivel,
      fecha: new Date().toISOString(),
      usuarioUid: uid,
      usuarioNombre: nombre,
      motivo: motivo.trim(),
      destinatarios,
    };
    const historial = Array.isArray(datos['historialEscalado']) ? datos['historialEscalado'] : [];
    await updateDoc(referencia, {
      escaladoNivel: nivel,
      estadoAlerta: 'Urgente',
      historialEscalado: [...historial, entrada],
      updatedAt: entrada.fecha,
      updatedBy: uid,
    });
    await this.notificaciones.crearGenerica({
      modulo: 'agenda',
      referenciaId: id,
      codigo: `ESC-${String(datos['titulo'] ?? 'ALERTA').slice(0, 12)}`,
      titulo: `Alerta escalada nivel ${nivel}: ${String(datos['titulo'] ?? '')}`,
      mensaje: motivo.trim() || `Escalamiento de la actividad programada del ${String(datos['fecha'] ?? '')}.`,
      prioridad: nivel === 2 ? 'Crítica' : 'Alta',
      roles: destinatarios,
    });
  }
}
