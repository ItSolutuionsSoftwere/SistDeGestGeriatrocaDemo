import { Injectable, inject } from '@angular/core';
import {
  addDoc, collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { ResidentesService } from '../residentes/residentes.service';
import {
  AutorizacionFamiliar,
  ComunicacionFamiliar,
  DocumentoAutorizadoFamiliar,
  NotificacionFamiliar,
  PermisoFamiliar,
  ResidenteFamiliar,
  SolicitudAdministrativa,
  SolicitudVisita,
  idAutorizacionFamiliar,
} from './portal-familiar.model';

@Injectable({ providedIn: 'root' })
export class PortalFamiliaresService {
  private readonly auth = inject(AuthService);
  private readonly residentesService = inject(ResidentesService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  private get usuario(): { uid: string; nombre: string; email: string; rol: string } {
    const u = this.auth.usuario();
    return { uid: u?.uid ?? '', nombre: u?.nombre ?? '', email: u?.email ?? '', rol: u?.rol ?? '' };
  }

  async estaHabilitado(): Promise<boolean> {
    try {
      const snap = await getDoc(doc(db, 'residencias', this.residenciaId));
      return snap.exists() && snap.data()?.['portalFamiliaresHabilitado'] === true;
    } catch {
      return false;
    }
  }

  async obtenerInfoInstitucional(): Promise<Record<string, unknown>> {
    try {
      const snap = await getDoc(doc(db, 'residencias', this.residenciaId));
      const d = snap.data() ?? {};
      return {
        nombre: d['nombre'] ?? '', subtitulo: d['subtitulo'] ?? '',
        telefono: d['telefono'] ?? '', email: d['email'] ?? '',
        direccion: d['direccion'] ?? '', contacto: d['contacto'] ?? '', sitioWeb: d['sitioWeb'] ?? '',
      };
    } catch {
      return {};
    }
  }

  /** Devuelve residentes para la institución (uso administrativo). */
  async residentesParaAutorizar(): Promise<{ id: string; nombre: string }[]> {
    const lista = await this.residentesService.listar();
    return lista.map((r) => ({ id: r.id, nombre: `${r.apellido}, ${r.nombre}` }));
  }

  async listarAutorizaciones(): Promise<AutorizacionFamiliar[]> {
    const q = query(collection(db, 'autorizacionesFamiliares'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AutorizacionFamiliar)
      .sort((a, b) => a.residenteNombre.localeCompare(b.residenteNombre));
  }

  async listarMisAutorizaciones(): Promise<AutorizacionFamiliar[]> {
    const q = query(collection(db, 'autorizacionesFamiliares'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AutorizacionFamiliar)
      .filter((a) => a.estado === 'Activa');
  }

  async otorgarAutorizacion(datos: {
    residenteId: string;
    residenteNombre: string;
    familiarUid: string;
    familiarNombre: string;
    familiarEmail: string;
    contactoId?: string;
    permisos: PermisoFamiliar[];
  }): Promise<void> {
    const { uid, nombre } = this.usuario;
    const id = idAutorizacionFamiliar(this.residenciaId, datos.residenteId, datos.familiarUid);
    const ahora = new Date().toISOString();
    const referencia = doc(db, 'autorizacionesFamiliares', id);
    const previo = await getDoc(referencia);
    const base = {
      ...datos,
      contactoId: datos.contactoId ?? '',
      residenciaId: this.residenciaId,
      estado: 'Activa' as const,
      permisos: datos.permisos,
      updatedAt: ahora,
      revocadoPorUid: '', revocadoPorNombre: '', revocadoEn: '', motivoRevocacion: '',
    };

    if (previo.exists()) {
      await updateDoc(referencia, base);
    } else {
      await setDoc(referencia, { ...base, creadoPorUid: uid, creadoPorNombre: nombre, createdAt: ahora });
    }
  }

  async revocarAutorizacion(id: string, motivo: string): Promise<void> {
    const referencia = doc(db, 'autorizacionesFamiliares', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La autorización');
    const { uid, nombre } = this.usuario;
    const ahora = new Date().toISOString();
    await updateDoc(referencia, {
      estado: 'Revocada',
      revocadoPorUid: uid,
      revocadoPorNombre: nombre,
      revocadoEn: ahora,
      motivoRevocacion: motivo.trim(),
      updatedAt: ahora,
    });
  }

  /** Vista segura derivada de autorizaciones activas; no lee documentos crudos de residentes. */
  async listarMisResidentes(): Promise<ResidenteFamiliar[]> {
    const autorizaciones = await this.listarMisAutorizaciones();
    const ahora = new Date().toISOString();
    return autorizaciones.map((a) => ({
      id: a.id,
      residenciaId: a.residenciaId,
      residenteId: a.residenteId,
      autorizacionId: a.id,
      familiarUid: a.familiarUid,
      nombre: a.residenteNombre.split(',')[1]?.trim() ?? a.residenteNombre,
      apellido: a.residenteNombre.split(',')[0]?.trim() ?? '',
      nombreCompleto: a.residenteNombre,
      estado: 'Activo',
      infoAutorizada: 'Información institucional autorizada.',
      actualizadoEn: ahora,
    }));
  }

  async listarDocumentosAutorizados(residenteId?: string): Promise<DocumentoAutorizadoFamiliar[]> {
    const q = query(collection(db, 'documentosAutorizadosFamiliares'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as DocumentoAutorizadoFamiliar)
      .filter((d) => !residenteId || d.residenteId === residenteId);
  }

  async listarVisitas(residenteId?: string): Promise<SolicitudVisita[]> {
    const q = query(collection(db, 'solicitudesVisitas'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SolicitudVisita)
      .filter((v) => !residenteId || v.residenteId === residenteId)
      .sort((a, b) => `${a.fecha} ${a.horaInicio}`.localeCompare(`${b.fecha} ${b.horaInicio}`));
  }

  async listarVisitasAdmin(): Promise<SolicitudVisita[]> {
    const q = query(collection(db, 'solicitudesVisitas'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SolicitudVisita);
  }

  async solicitarVisita(datos: {
    residenteId: string;
    residenteNombre: string;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    motivo: string;
  }): Promise<void> {
    const { uid, nombre } = this.usuario;
    await addDoc(collection(db, 'solicitudesVisitas'), {
      ...datos,
      residenciaId: this.residenciaId,
      familiarUid: uid,
      familiarNombre: nombre,
      estado: 'Solicitada',
      respuesta: '',
      createdAt: new Date().toISOString(),
      updatedAt: '',
    });
  }

  async listarComunicaciones(residenteId?: string): Promise<ComunicacionFamiliar[]> {
    const q = query(collection(db, 'comunicacionesFamiliares'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ComunicacionFamiliar)
      .filter((c) => !residenteId || c.residenteId === residenteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async enviarComunicacion(datos: { residenteId: string; asunto: string; mensaje: string }): Promise<void> {
    const { uid, nombre } = this.usuario;
    await addDoc(collection(db, 'comunicacionesFamiliares'), {
      ...datos,
      residenciaId: this.residenciaId,
      familiarUid: uid,
      familiarNombre: nombre,
      origen: 'familiar',
      createdAt: new Date().toISOString(),
      createdByUid: uid,
      leidaPorFamiliar: true,
      leidaPorResidencia: false,
    });
  }

  async listarNotificaciones(residenteId?: string): Promise<NotificacionFamiliar[]> {
    const q = query(collection(db, 'notificacionesFamiliares'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as NotificacionFamiliar)
      .filter((n) => !residenteId || n.residenteId === residenteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async marcarNotificacionLeida(id: string): Promise<void> {
    const referencia = doc(db, 'notificacionesFamiliares', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La notificación');
    await updateDoc(referencia, { leida: true, leidaEn: new Date().toISOString() });
  }

  async listarSolicitudesAdministrativas(residenteId?: string): Promise<SolicitudAdministrativa[]> {
    const q = query(collection(db, 'solicitudesAdministrativasFamiliares'),
      where('residenciaId', '==', this.residenciaId),
      where('familiarUid', '==', this.usuario.uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SolicitudAdministrativa)
      .filter((s) => !residenteId || s.residenteId === residenteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async crearSolicitudAdministrativa(datos: {
    residenteId: string;
    residenteNombre: string;
    tipo: string;
    asunto: string;
    mensaje: string;
  }): Promise<void> {
    const { uid, nombre } = this.usuario;
    await addDoc(collection(db, 'solicitudesAdministrativasFamiliares'), {
      ...datos,
      residenciaId: this.residenciaId,
      familiarUid: uid,
      familiarNombre: nombre,
      estado: 'Abierta',
      respuesta: '',
      createdAt: new Date().toISOString(),
      updatedAt: '',
    });
  }
}
