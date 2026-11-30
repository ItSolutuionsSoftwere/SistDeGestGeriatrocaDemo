import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import {
  CorreccionIncidente,
  DatosIncidente,
  Incidente,
} from './incidente.model';

/** Campos que pueden corregirse; cualquier otro cambio queda bloqueado en el servidor. */
export type CambiosIncidente = Partial<Pick<
  Incidente,
  | 'estado' | 'prioridad' | 'seguimiento' | 'testigos' | 'medidasTomadas'
  | 'familiaresNotificados' | 'familiaresDetalle' | 'familiaresNotificadoPor' | 'familiaresNotificadoEn'
  | 'derivacionDetalle' | 'derivacionDestino' | 'profesionalUid' | 'profesionalNombre'
  | 'intervinientes'
>>;

const ETIQUETAS: Record<string, string> = {
  estado: 'Estado', prioridad: 'Prioridad', seguimiento: 'Seguimiento', testigos: 'Testigos',
  medidasTomadas: 'Medidas tomadas', familiaresNotificados: 'Comunicación con familiares',
  familiaresDetalle: 'Detalle de comunicación', derivacionDetalle: 'Detalle de derivación',
  derivacionDestino: 'Destino de derivación', profesionalUid: 'Profesional interviniente',
  profesionalNombre: 'Profesional interviniente', intervinientes: 'Personal interviniente',
};

@Injectable({ providedIn: 'root' })
export class IncidentesService {
  private readonly auth = inject(AuthService);
  private readonly notificaciones = inject(NotificacionesService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get autorNombre(): string {
    return this.auth.usuario()?.nombre || this.auth.usuario()?.email || '';
  }

  private get autorUid(): string {
    return this.auth.usuario()?.uid ?? '';
  }

  private fechaHoraLocal(): { fecha: string; hora: string } {
    const ahora = new Date();
    const dos = (n: number) => String(n).padStart(2, '0');
    return {
      fecha: `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`,
      hora: `${dos(ahora.getHours())}:${dos(ahora.getMinutes())}`,
    };
  }

  /** Identificador único legible: fecha + prefijo del ID de documento de Firestore. */
  nuevoId(): string {
    return doc(collection(db, 'incidentes')).id;
  }

  private codigo(id: string, fecha: string): string {
    return `INC-${fecha.replace(/-/g, '')}-${id.slice(0, 6).toUpperCase()}`;
  }

  async listar(): Promise<Incidente[]> {
    const q = query(collection(db, 'incidentes'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Incidente);
    return items.sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '') ||
      (b.hora || '').localeCompare(a.hora || ''));
  }

  async crear(datos: DatosIncidente, id: string): Promise<void> {
    const ahora = new Date().toISOString();
    const notificar = datos.prioridad === 'Alta' || datos.prioridad === 'Crítica';
    const codigo = this.codigo(id, datos.fecha);
    await setDoc(doc(db, 'incidentes', id), {
      ...datos,
      id,
      codigo,
      residenciaId: this.residenciaId,
      notificacionesEnviadas: notificar,
      correcciones: [],
      autorUid: this.autorUid,
      autorNombre: this.autorNombre,
      createdAt: ahora,
      updatedAt: '',
      updatedBy: '',
    });
    if (notificar) {
      await this.notificaciones.crearParaIncidente(
        id, codigo, `Incidente ${datos.prioridad}: ${datos.tipo}`,
        `${datos.lugar}. ${datos.descripcion.slice(0, 160)}`, datos.prioridad);
    }
  }

  /** Toda corrección agrega una entrada inmutable con campo, valor anterior y nuevo. */
  async actualizar(id: string, cambios: CambiosIncidente, residenteNombre = ''): Promise<void> {
    const referencia = doc(db, 'incidentes', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'El incidente');
    const anterior = snap.data() ?? {};
    const ahora = new Date().toISOString();
    const usuarioUid = this.autorUid;

    const entradas: CorreccionIncidente[] = Object.entries(cambios)
      .filter(([campo, valor]) => {
        if (!(campo in anterior)) return true;
        return JSON.stringify(anterior[campo]) !== JSON.stringify(valor);
      })
      .map(([campo, valor]) => ({
        fecha: ahora,
        usuarioUid,
        usuarioNombre: this.autorNombre,
        campo: ETIQUETAS[campo] ?? campo,
        antes: this.plano(anterior[campo]),
        despues: this.plano(valor),
      }));

    const anteriores = Array.isArray(anterior['correcciones']) ? anterior['correcciones'] : [];
    const actualizacion: Record<string, unknown> = {
      ...cambios,
      correcciones: [...anteriores, ...entradas],
      updatedAt: ahora,
      updatedBy: usuarioUid,
    };
    if (residenteNombre) actualizacion['residenteNombre'] = residenteNombre;

    const nuevaPrioridad = cambios.prioridad ?? (anterior['prioridad'] as string);
    const escalo = (nuevaPrioridad === 'Alta' || nuevaPrioridad === 'Crítica')
      && anterior['notificacionesEnviadas'] !== true;
    if (escalo) {
      actualizacion['notificacionesEnviadas'] = true;
    }

    await updateDoc(referencia, actualizacion);

    if (escalo) {
      const codigo = String(anterior['codigo'] ?? id);
      await this.notificaciones.crearParaIncidente(
        id, codigo, `Incidente ${nuevaPrioridad}: ${anterior['tipo'] ?? 'Incidente'}`,
        `${anterior['lugar'] ?? ''}. ${String(anterior['descripcion'] ?? '').slice(0, 160)}`,
        nuevaPrioridad as Incidente['prioridad']);
    }
  }

  private plano(valor: unknown): string {
    if (valor === undefined || valor === null || valor === '') return '—';
    if (Array.isArray(valor)) return valor.length ? valor.join(', ') : '—';
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
    return String(valor);
  }
}
