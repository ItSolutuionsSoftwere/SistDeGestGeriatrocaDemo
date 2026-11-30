import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { db, functions, storage } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { normalizarErrorStorage } from '../../core/firebase-errores';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { NotificacionesService, ROLES_NOTIFICADOS } from '../../core/services/notificaciones.service';
import {
  AdjuntoDocumento,
  CambiosDocumento,
  DatosDocumento,
  Documento,
  TipoAceptacion,
  estadoVencimiento,
  hoyIso,
} from './documento.model';

@Injectable({ providedIn: 'root' })
export class DocumentalService {
  private readonly auth = inject(AuthService);
  private readonly notificaciones = inject(NotificacionesService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get usuario(): { uid: string; nombre: string; rol: string } {
    const u = this.auth.usuario();
    return {
      uid: u?.uid ?? '',
      nombre: u?.nombre || u?.email || '',
      rol: u?.rol ?? '',
    };
  }

  private get puedeVerConfidencial(): boolean {
    const rol = this.usuario.rol;
    return rol === 'Administrador' || rol === 'Profesional' || rol === 'Administrativo' ||
      this.auth.tienePermiso('documentos.administrar');
  }

  nuevoId(): string {
    return doc(collection(db, 'documentosLegajo')).id;
  }

  async listar(): Promise<Documento[]> {
    const base = query(collection(db, 'documentosLegajo'), where('residenciaId', '==', this.residenciaId));
    const q = this.puedeVerConfidencial
      ? base
      : query(collection(db, 'documentosLegajo'),
          where('residenciaId', '==', this.residenciaId),
          where('nivelAcceso', '!=', 'Confidencial'));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Documento);
    return items.sort((a, b) =>
      (b.ultimaModificacion || '').localeCompare(a.ultimaModificacion || ''));
  }

  async crear(datos: DatosDocumento, id: string): Promise<void> {
    const { uid, nombre } = this.usuario;
    const ahora = new Date().toISOString();
    const vence = estadoVencimiento({
      fechaVencimiento: datos.fechaVencimiento,
      diasAnticipacion: datos.diasAnticipacion,
      estado: datos.estado,
    });
    const notificar = !!datos.fechaVencimiento &&
      (vence === 'Próximo a vencer' || vence === 'Vencido') &&
      datos.estado !== 'Inactivo' && datos.estado !== 'Sustituido';

    await setDoc(doc(db, 'documentosLegajo', id), {
      ...datos,
      residenciaId: this.residenciaId,
      cargadoPorUid: uid,
      cargadoPorNombre: nombre,
      fechaCarga: ahora,
      numeroVersion: 1,
      historial: [{
        version: 1,
        fecha: ahora,
        usuarioUid: uid,
        usuarioNombre: nombre,
        accion: 'Carga',
        detalle: `Carga de documento ${datos.tipoDocumento}.`,
      }],
      aceptaciones: [],
      alertaVencimientoEnviada: notificar,
      ultimaModificacion: ahora,
      modificadoPorUid: uid,
      modificadoPorNombre: nombre,
    });

    if (notificar) {
      await this.notificaciones.crearGenerica({
        modulo: 'documental',
        referenciaId: id,
        codigo: `DOC-${id.slice(0, 6).toUpperCase()}`,
        titulo: `Documento ${vence === 'Vencido' ? 'vencido' : 'próximo a vencer'}: ${datos.titulo}`,
        mensaje: `Vencimiento ${datos.fechaVencimiento}. Revisá el legajo documental.`,
        prioridad: vence === 'Vencido' ? 'Alta' : 'Media',
        roles: ROLES_NOTIFICADOS,
      });
    }
  }

  /**
   * Registro de acceso auditado. Es complementario: si Cloud Functions no está disponible
   * (plan Spark), abrir el documento no debe fallar.
   */
  async registrarAcceso(id: string): Promise<void> {
    try {
      await httpsCallable(functions, 'registrarAccesoDocumento')({ id });
    } catch {
      // La trazabilidad server-side queda pendiente; el acceso al documento continúa.
    }
  }

  async actualizar(id: string, cambios: CambiosDocumento): Promise<void> {
    const referencia = doc(db, 'documentosLegajo', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'El documento');
    const anterior = snap.data() ?? {};
    const { uid, nombre } = this.usuario;
    const ahora = new Date().toISOString();
    const version = Number(anterior['numeroVersion'] ?? 1) + 1;
    const historial = Array.isArray(anterior['historial']) ? anterior['historial'] : [];

    const nuevaFechaVenc = cambios.fechaVencimiento ?? String(anterior['fechaVencimiento'] ?? '');
    const dias = cambios.diasAnticipacion ?? Number(anterior['diasAnticipacion'] ?? 0);
    const estado = cambios.estado ?? (anterior['estado'] as Documento['estado']);
    const vence = estadoVencimiento({ fechaVencimiento: nuevaFechaVenc, diasAnticipacion: dias, estado }, hoyIso());
    const notificar = anterior['alertaVencimientoEnviada'] !== true &&
      !!nuevaFechaVenc && (vence === 'Próximo a vencer' || vence === 'Vencido');

    await updateDoc(referencia, {
      ...cambios,
      numeroVersion: version,
      historial: [...historial, {
        version,
        fecha: ahora,
        usuarioUid: uid,
        usuarioNombre: nombre,
        accion: 'Actualización',
        detalle: Object.keys(cambios).join(', ') || 'Actualización de datos.',
      }],
      ultimaModificacion: ahora,
      modificadoPorUid: uid,
      modificadoPorNombre: nombre,
      alertaVencimientoEnviada: anterior['alertaVencimientoEnviada'] === true || notificar,
    });

    if (notificar) {
      await this.notificaciones.crearGenerica({
        modulo: 'documental',
        referenciaId: id,
        codigo: `DOC-${id.slice(0, 6).toUpperCase()}`,
        titulo: `Documento ${vence === 'Vencido' ? 'vencido' : 'próximo a vencer'}: ${String(anterior['titulo'] ?? '')}`,
        mensaje: `Vencimiento ${nuevaFechaVenc}. Revisá el legajo documental.`,
        prioridad: vence === 'Vencido' ? 'Alta' : 'Media',
        roles: ROLES_NOTIFICADOS,
      });
    }
  }

  async registrarAceptacion(id: string, tipo: TipoAceptacion, observaciones: string): Promise<void> {
    const referencia = doc(db, 'documentosLegajo', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'El documento');
    const anterior = snap.data() ?? {};
    const { uid, nombre, rol } = this.usuario;
    const ahora = new Date().toISOString();
    const version = Number(anterior['numeroVersion'] ?? 1) + 1;
    const historial = Array.isArray(anterior['historial']) ? anterior['historial'] : [];
    const aceptaciones = Array.isArray(anterior['aceptaciones']) ? anterior['aceptaciones'] : [];
    const estadoActual = anterior['estado'] as Documento['estado'];
    const estado = estadoActual === 'Vencido' || estadoActual === 'Inactivo' ? estadoActual : 'Aceptado';

    await updateDoc(referencia, {
      aceptaciones: [...aceptaciones, {
        tipo, usuarioUid: uid, usuarioNombre: nombre, rol, fecha: ahora, observaciones: observaciones.trim(),
      }],
      estado,
      numeroVersion: version,
      historial: [...historial, {
        version, fecha: ahora, usuarioUid: uid, usuarioNombre: nombre,
        accion: tipo, detalle: observaciones.trim() || 'Sin observaciones.',
      }],
      ultimaModificacion: ahora,
      modificadoPorUid: uid,
      modificadoPorNombre: nombre,
    });
  }

  async subirAdjunto(documentoId: string, archivo: File): Promise<AdjuntoDocumento> {
    const nombre = archivo.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'archivo';
    const path = `residencias/${this.residenciaId}/documentos/${documentoId}/${Date.now()}-${nombre}`;
    try {
      const referencia = ref(storage, path);
      await uploadBytes(referencia, archivo, { contentType: archivo.type || 'application/octet-stream' });
      const url = await getDownloadURL(referencia);
      return {
        path,
        url,
        nombre: archivo.name,
        contentType: archivo.type || 'application/octet-stream',
        size: archivo.size,
      };
    } catch (error) {
      throw normalizarErrorStorage(error, 'Adjunto del documento');
    }
  }
}
