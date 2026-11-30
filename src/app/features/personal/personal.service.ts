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
  DatosLicencia,
  DatosPersonal,
  DatosTurno,
  Licencia,
  Personal,
  Turno,
} from './personal.model';

@Injectable({ providedIn: 'root' })
export class PersonalService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  async listar(): Promise<Personal[]> {
    const q = query(collection(db, 'personal'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Personal);
    return items.sort((a, b) => a.apellido.localeCompare(b.apellido) || a.nombre.localeCompare(b.nombre));
  }

  async obtener(id: string): Promise<Personal | null> {
    const snap = await getDoc(doc(db, 'personal', id));
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) return null;
    return { id: snap.id, ...snap.data() } as Personal;
  }

  async crear(datos: DatosPersonal): Promise<string> {
    const ref = await addDoc(collection(db, 'personal'), {
      ...datos,
      residenciaId: this.residenciaId,
      createdBy: this.auth.usuario()?.uid ?? '',
    });
    return ref.id;
  }

  async actualizar(id: string, cambios: Partial<DatosPersonal>): Promise<void> {
    const ref = doc(db, 'personal', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'el personal');

    await updateDoc(ref, {
      ...cambios,
      updatedBy: this.auth.usuario()?.uid ?? '',
    });
  }

  private ruta(personalId: string, sub: 'turnos' | 'licencias') {
    return collection(db, 'personal', personalId, sub);
  }

  async listarTurnos(personalId: string): Promise<Turno[]> {
    const snap = await getDocs(this.ruta(personalId, 'turnos'));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Turno);
    return items.sort((a, b) => b.fecha.localeCompare(a.fecha) || a.horaInicio.localeCompare(b.horaInicio));
  }

  /** Reutiliza las subcolecciones de turnos; no crea otra colección. */
  async listarTodosLosTurnos(): Promise<Turno[]> {
    const personal = await this.listar();
    const listas = await Promise.all(personal.map((p) => this.listarTurnos(p.id)));
    return listas.flat().filter((t) => t.residenciaId === this.residenciaId)
      .sort((a, b) => `${b.fecha} ${b.horaInicio}`.localeCompare(`${a.fecha} ${a.horaInicio}`));
  }

  private async verificarPersonal(personalId: string): Promise<void> {
    const snap = await getDoc(doc(db, 'personal', personalId));
    confirmarResidencia(snap.data(), this.residenciaId, 'el personal');
  }

  async crearTurno(personalId: string, datos: DatosTurno): Promise<void> {
    await this.verificarPersonal(personalId);
    await addDoc(this.ruta(personalId, 'turnos'), {
      ...datos,
      personalId,
      residenciaId: this.residenciaId,
    });
  }

  async eliminarTurno(personalId: string, id: string): Promise<void> {
    await this.verificarPersonal(personalId);
    const ref = doc(db, 'personal', personalId, 'turnos', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'el turno');
    await deleteDoc(ref);
  }

  async listarLicencias(personalId: string): Promise<Licencia[]> {
    const snap = await getDocs(this.ruta(personalId, 'licencias'));
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Licencia);
    return items.sort((a, b) => b.fechaDesde.localeCompare(a.fechaDesde));
  }

  async crearLicencia(personalId: string, datos: DatosLicencia): Promise<void> {
    await this.verificarPersonal(personalId);
    await addDoc(this.ruta(personalId, 'licencias'), {
      ...datos,
      estado: 'Solicitada',
      personalId,
      residenciaId: this.residenciaId,
    });
  }

  async cambiarEstadoLicencia(personalId: string, id: string, estado: Licencia['estado']): Promise<void> {
    await this.verificarPersonal(personalId);
    const ref = doc(db, 'personal', personalId, 'licencias', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'la licencia');
    await updateDoc(ref, { estado });
  }
}
