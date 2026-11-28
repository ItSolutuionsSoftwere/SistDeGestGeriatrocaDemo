import { Injectable, inject } from '@angular/core';
import { addDoc, collection, doc, getDoc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import {
  AdministracionMedicacion,
  DatosAdministracion,
  DatosIndicacion,
  IndicacionMedicacion,
} from './medicamento.model';

@Injectable({ providedIn: 'root' })
export class MedicamentosService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  async listarIndicaciones(): Promise<IndicacionMedicacion[]> {
    const q = query(collection(db, 'indicacionesMedicacion'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as IndicacionMedicacion);
    return items.sort((a, b) =>
      a.residenteNombre.localeCompare(b.residenteNombre) || b.createdAt.localeCompare(a.createdAt));
  }

  async crearIndicacion(datos: DatosIndicacion, residenteNombre: string): Promise<void> {
    const usuario = this.auth.usuario();
    await addDoc(collection(db, 'indicacionesMedicacion'), {
      ...datos,
      residenciaId: this.residenciaId,
      residenteNombre,
      activa: true,
      indicadoPorUid: usuario?.uid ?? '',
      indicadoPorNombre: usuario?.nombre ?? '',
      createdAt: new Date().toISOString(),
    });
  }

  /** Baja lógica: no se reescribe la indicación clínica, solo se marca como inactiva. */
  async desactivarIndicacion(id: string): Promise<void> {
    const ref = doc(db, 'indicacionesMedicacion', id);
    const snap = await getDoc(ref);
    confirmarResidencia(snap.data(), this.residenciaId, 'la indicación');

    await updateDoc(ref, {
      activa: false,
      updatedBy: this.auth.usuario()?.uid ?? '',
      updatedAt: new Date().toISOString(),
    });
  }

  async listarAdministraciones(): Promise<AdministracionMedicacion[]> {
    const q = query(collection(db, 'administracionesMedicacion'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AdministracionMedicacion);
    return items.sort((a, b) => b.fechaAdministracion.localeCompare(a.fechaAdministracion));
  }

  /**
   * Solo se llama después de la confirmación explícita del usuario en la UI.
   * `confirmadoPor` se fija acá y se valida en firestore.rules contra request.auth.uid.
   */
  async registrarAdministracion(datos: DatosAdministracion): Promise<void> {
    const usuario = this.auth.usuario();
    await addDoc(collection(db, 'administracionesMedicacion'), {
      ...datos,
      residenciaId: this.residenciaId,
      confirmado: true,
      confirmadoPor: usuario?.uid ?? '',
      confirmadoPorNombre: usuario?.nombre ?? '',
      administradoPorUid: usuario?.uid ?? '',
      administradoPorNombre: usuario?.nombre ?? '',
      createdAt: new Date().toISOString(),
    });
  }
}
