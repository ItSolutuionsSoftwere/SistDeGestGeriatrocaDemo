import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { Cama, DatosCama, DatosHabitacion, Habitacion } from './habitacion.model';

@Injectable({ providedIn: 'root' })
export class HabitacionesService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  async listar(): Promise<Habitacion[]> {
    const q = query(collection(db, 'habitaciones'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Habitacion);
    return items.sort((a, b) => a.numero.localeCompare(b.numero, undefined, { numeric: true }));
  }

  async obtener(id: string): Promise<Habitacion | null> {
    const snap = await getDoc(doc(db, 'habitaciones', id));
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) return null;
    return { id: snap.id, ...snap.data() } as Habitacion;
  }

  async crear(datos: DatosHabitacion): Promise<string> {
    const ref = await addDoc(collection(db, 'habitaciones'), {
      ...datos,
      capacidad: Number(datos.capacidad),
      residenciaId: this.residenciaId,
      createdBy: this.auth.usuario()?.uid ?? '',
    });
    return ref.id;
  }

  async actualizar(id: string, cambios: Partial<DatosHabitacion>): Promise<void> {
    const ref = doc(db, 'habitaciones', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'la habitación');

    await updateDoc(ref, {
      ...cambios,
      capacidad: Number(cambios.capacidad),
      updatedBy: this.auth.usuario()?.uid ?? '',
    });
  }

  async listarTodasLasCamas(): Promise<Cama[]> {
    const q = query(collection(db, 'camas'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Cama);
  }

  async listarCamas(habitacionId: string): Promise<Cama[]> {
    const q = query(
      collection(db, 'camas'),
      where('residenciaId', '==', this.residenciaId),
      where('habitacionId', '==', habitacionId)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Cama);
    return items.sort((a, b) => a.numero.localeCompare(b.numero, undefined, { numeric: true }));
  }

  async crearCama(habitacionId: string, datos: DatosCama): Promise<void> {
    const habitacion = await getDoc(doc(db, 'habitaciones', habitacionId));
    confirmarResidencia(habitacion.data(), this.residenciaId, 'la habitación');

    await addDoc(collection(db, 'camas'), {
      ...datos,
      habitacionId,
      residenciaId: this.residenciaId,
      residenteId: '',
      createdBy: this.auth.usuario()?.uid ?? '',
    });
  }

  async actualizarCama(id: string, cambios: Partial<DatosCama>): Promise<void> {
    const ref = doc(db, 'camas', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'la cama');
    await updateDoc(ref, cambios);
  }

  /** Asigna la cama y actualiza al residente en la misma transacción. */
  async asignarResidente(camaId: string, residenteId: string): Promise<void> {
    const ref = doc(db, 'camas', camaId);
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) {
      throw new Error('La cama no pertenece a tu residencia.');
    }
    const cama = snap.data();
    const residente = await getDoc(doc(db, 'residentes', residenteId));
    confirmarResidencia(residente.data(), this.residenciaId, 'el residente');

    const batch = writeBatch(db);

    if (cama['residenteId']) {
      const anterior = await getDoc(doc(db, 'residentes', String(cama['residenteId'])));
      if (anterior.exists()) {
        confirmarResidencia(anterior.data(), this.residenciaId, 'el residente');
        batch.update(doc(db, 'residentes', String(cama['residenteId'])), { habitacionId: '' });
      }
    }

    batch.update(ref, {
      residenteId,
      estado: 'Ocupada',
      fechaAsignacion: new Date().toISOString(),
    });
    batch.update(doc(db, 'residentes', residenteId), {
      habitacionId: String(cama['habitacionId']),
    });

    await batch.commit();
  }

  /** Libera la cama y limpia la asignación del residente en la misma transacción. */
  async liberarCama(camaId: string): Promise<void> {
    const ref = doc(db, 'camas', camaId);
    const snap = await getDoc(ref);
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) {
      throw new Error('La cama no pertenece a tu residencia.');
    }
    const cama = snap.data();
    const batch = writeBatch(db);

    batch.update(ref, { residenteId: '', estado: 'Libre', fechaAsignacion: '' });
    if (cama['residenteId']) {
      const anterior = await getDoc(doc(db, 'residentes', String(cama['residenteId'])));
      if (anterior.exists()) {
        confirmarResidencia(anterior.data(), this.residenciaId, 'el residente');
        batch.update(doc(db, 'residentes', String(cama['residenteId'])), { habitacionId: '' });
      }
    }

    await batch.commit();
  }
}
