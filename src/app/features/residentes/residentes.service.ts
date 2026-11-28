import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import {
  Contacto,
  DatosContacto,
  DatosResidente,
  Residente,
} from './residente.model';

@Injectable({ providedIn: 'root' })
export class ResidentesService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  async listar(): Promise<Residente[]> {
    const q = query(collection(db, 'residentes'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Residente);
    return items.sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));
  }

  async obtener(id: string): Promise<Residente | null> {
    const snap = await getDoc(doc(db, 'residentes', id));
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) return null;
    return { id: snap.id, ...snap.data() } as Residente;
  }

  async crear(datos: DatosResidente): Promise<string> {
    const ref = await addDoc(collection(db, 'residentes'), {
      ...datos,
      residenciaId: this.residenciaId,
      createdBy: this.auth.usuario()?.uid ?? '',
      createdAt: new Date().toISOString(),
    });
    return ref.id;
  }

  async actualizar(id: string, cambios: Partial<DatosResidente>): Promise<void> {
    const ref = doc(db, 'residentes', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'el residente');

    await updateDoc(ref, {
      ...cambios,
      updatedBy: this.auth.usuario()?.uid ?? '',
      updatedAt: new Date().toISOString(),
    });
  }

  async listarContactos(residenteId: string): Promise<Contacto[]> {
    const q = query(
      collection(db, 'contactos'),
      where('residenciaId', '==', this.residenciaId),
      where('residenteId', '==', residenteId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Contacto);
  }

  async crearContacto(residenteId: string, datos: DatosContacto): Promise<void> {
    await addDoc(collection(db, 'contactos'), {
      ...datos,
      residenciaId: this.residenciaId,
      residenteId,
    });
  }

  async actualizarContacto(id: string, cambios: Partial<DatosContacto>): Promise<void> {
    const ref = doc(db, 'contactos', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'el contacto');
    await updateDoc(ref, cambios);
  }

  /** Solo para corregir un alta equivocada; las bajas de residentes se hacen cambiando el estado. */
  async eliminarContacto(id: string): Promise<void> {
    const ref = doc(db, 'contactos', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'el contacto');
    await deleteDoc(ref);
  }
}
