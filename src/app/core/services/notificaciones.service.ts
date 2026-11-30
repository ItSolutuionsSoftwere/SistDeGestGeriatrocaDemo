import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../auth/auth.service';
import { confirmarResidencia } from '../firestore/propiedad';
import { PrioridadIncidente } from '../../features/incidentes/incidente.model';

export const ROLES_NOTIFICADOS = ['Administrador', 'Profesional', 'Cuidador', 'Administrativo'] as const;

export interface NotificacionInterna {
  id: string;
  residenciaId: string;
  incidenteId: string;
  modulo?: string;
  referenciaId?: string;
  codigo: string;
  titulo: string;
  mensaje: string;
  prioridad: PrioridadIncidente;
  destinatarioRol: string;
  leida: boolean;
  leidaPor: string;
  leidaEn: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  /** Se filtra en memoria para no exigir índice compuesto con dos igualdades. */
  async listarNoLeidas(): Promise<NotificacionInterna[]> {
    const q = query(collection(db, 'notificaciones'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as NotificacionInterna)
      .filter((n) => n.leida !== true);
    return items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }

  async crearParaIncidente(
    incidenteId: string,
    codigo: string,
    titulo: string,
    mensaje: string,
    prioridad: PrioridadIncidente,
  ): Promise<void> {
    await this.crearGenerica({
      modulo: 'incidentes', referenciaId: incidenteId, incidenteId,
      codigo, titulo, mensaje, prioridad, roles: ROLES_NOTIFICADOS,
    });
  }

  /** Notificación genérica: la usan incidentes y agenda; mantiene `incidenteId` por compatibilidad con las reglas. */
  async crearGenerica(datos: {
    modulo: string;
    referenciaId: string;
    incidenteId?: string;
    codigo: string;
    titulo: string;
    mensaje: string;
    prioridad: PrioridadIncidente;
    roles: readonly string[];
  }): Promise<void> {
    const batch = writeBatch(db);
    const creadoEn = new Date().toISOString();
    for (const destinatarioRol of datos.roles) {
      batch.set(doc(collection(db, 'notificaciones')), {
        residenciaId: this.residenciaId,
        modulo: datos.modulo,
        referenciaId: datos.referenciaId,
        incidenteId: datos.incidenteId ?? '',
        codigo: datos.codigo,
        titulo: datos.titulo,
        mensaje: datos.mensaje,
        prioridad: datos.prioridad,
        destinatarioRol,
        leida: false,
        leidaPor: '',
        leidaEn: '',
        createdAt: creadoEn,
      });
    }
    await batch.commit();
  }

  async marcarLeida(id: string): Promise<void> {
    const referencia = doc(db, 'notificaciones', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La notificación');
    await updateDoc(referencia, {
      leida: true,
      leidaPor: this.auth.usuario()?.uid ?? '',
      leidaEn: new Date().toISOString(),
    });
  }
}
