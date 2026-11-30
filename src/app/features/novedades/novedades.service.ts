import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { normalizarErrorStorage } from '../../core/firebase-errores';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import {
  AdjuntoNovedad,
  DatosNovedad,
  EstadoNovedad,
  Novedad,
} from './novedad.model';
import {
  DatosEntregaTurno,
  DatosRecepcionTurno,
  EntregaTurno,
} from './entrega-turno.model';

@Injectable({ providedIn: 'root' })
export class NovedadesService {
  private readonly auth = inject(AuthService);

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

  async listarNovedades(): Promise<Novedad[]> {
    const q = query(collection(db, 'novedades'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Novedad);
    return items.sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '') ||
      (b.hora || '').localeCompare(a.hora || ''));
  }

  /** ID generado por Firestore para poder subir los adjuntos antes de crear el documento. */
  nuevoIdNovedad(): string {
    return doc(collection(db, 'novedades')).id;
  }

  async crearNovedad(datos: DatosNovedad, id: string): Promise<void> {
    const { fecha, hora } = this.fechaHoraLocal();
    await setDoc(doc(db, 'novedades', id), {
      ...datos,
      residenciaId: this.residenciaId,
      fecha,
      hora,
      autorUid: this.autorUid,
      autorNombre: this.autorNombre,
      createdAt: new Date().toISOString(),
      updatedAt: '',
      updatedBy: '',
    });
  }

  async cambiarEstado(id: string, estado: EstadoNovedad): Promise<void> {
    const referencia = doc(db, 'novedades', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La novedad');
    await updateDoc(referencia, {
      estado,
      updatedAt: new Date().toISOString(),
      updatedBy: this.autorUid,
    });
  }

  async asignarResponsable(id: string, responsableUid: string, responsableNombre: string): Promise<void> {
    const referencia = doc(db, 'novedades', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La novedad');
    await updateDoc(referencia, {
      responsableUid,
      responsableNombre,
      updatedAt: new Date().toISOString(),
      updatedBy: this.autorUid,
    });
  }

  /** Sube el archivo a la ruta de la residencia; el servidor valida el tipo y el tamaño. */
  async subirAdjunto(novedadId: string, archivo: File): Promise<AdjuntoNovedad> {
    const nombre = archivo.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'archivo';
    const path = `residencias/${this.residenciaId}/novedades/${novedadId}/${Date.now()}-${nombre}`;
    try {
      const referencia = ref(storage, path);
      await uploadBytes(referencia, archivo, { contentType: archivo.type });
      const url = await getDownloadURL(referencia);
      return {
        path,
        url,
        nombre: archivo.name,
        contentType: archivo.type || 'application/octet-stream',
        size: archivo.size,
      };
    } catch (error) {
      throw normalizarErrorStorage(error, 'Adjunto de la novedad');
    }
  }

  async listarEntregas(): Promise<EntregaTurno[]> {
    const q = query(collection(db, 'entregasTurno'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as EntregaTurno);
    return items.sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '') ||
      (b.entregadoEn || '').localeCompare(a.entregadoEn || ''));
  }

  async crearEntrega(datos: DatosEntregaTurno): Promise<void> {
    const { fecha } = this.fechaHoraLocal();
    await addDoc(collection(db, 'entregasTurno'), {
      ...datos,
      residenciaId: this.residenciaId,
      fecha,
      entregadoUid: this.autorUid,
      entregadoNombre: this.autorNombre,
      entregadoEn: new Date().toISOString(),
      recibidoUid: '',
      recibidoNombre: '',
      recibidoEn: '',
      observacionesRecepcion: '',
      confirmada: false,
      createdAt: new Date().toISOString(),
      updatedAt: '',
    });
  }

  async confirmarRecepcion(id: string, datos: DatosRecepcionTurno): Promise<void> {
    const referencia = doc(db, 'entregasTurno', id);
    const snap = await getDoc(referencia);
    confirmarResidencia(snap.data(), this.residenciaId, 'La entrega de turno');
    if (snap.data()?.['confirmada'] === true) {
      throw new Error('Esta entrega ya fue confirmada por el turno entrante.');
    }
    await updateDoc(referencia, {
      ...datos,
      recibidoUid: this.autorUid,
      recibidoNombre: this.autorNombre,
      recibidoEn: new Date().toISOString(),
      confirmada: true,
      updatedAt: new Date().toISOString(),
    });
  }
}
