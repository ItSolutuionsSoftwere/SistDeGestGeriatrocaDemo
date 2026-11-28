import { Injectable, inject } from '@angular/core';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { confirmarResidencia } from '../../core/firestore/propiedad';
import { DatosCargo, DatosPago, MovimientoEconomico } from './movimiento.model';

@Injectable({ providedIn: 'root' })
export class AdministracionService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  async listar(): Promise<MovimientoEconomico[]> {
    const q = query(collection(db, 'cargosYPagos'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MovimientoEconomico);
    return items.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.createdAt.localeCompare(a.createdAt));
  }

  async crearCargo(datos: DatosCargo, residenteNombre: string): Promise<void> {
    const residente = await getDoc(doc(db, 'residentes', datos.residenteId));
    confirmarResidencia(residente.data(), this.residenciaId, 'el residente');
    const usuario = this.auth.usuario();
    await addDoc(collection(db, 'cargosYPagos'), {
      ...datos,
      monto: Number(datos.monto),
      residenteNombre,
      residenciaId: this.residenciaId,
      tipo: 'Cargo',
      estado: 'Pendiente',
      metodoPago: '',
      comprobante: '',
      cargoId: '',
      numeroRecibo: '',
      creadoPorUid: usuario?.uid ?? '',
      creadoPorNombre: usuario?.nombre ?? '',
      createdAt: new Date().toISOString(),
    });
  }

  /** El pago y la marcación del cargo como pagado se hacen en una sola transacción. */
  async registrarPago(datos: DatosPago, residenteNombre: string): Promise<void> {
    const usuario = this.auth.usuario();
    const cargoRef = doc(db, 'cargosYPagos', datos.cargoId);
    const pagoRef = doc(collection(db, 'cargosYPagos'));

    await runTransaction(db, async (tx) => {
      const snap = await tx.get(cargoRef);
      if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) {
        throw new Error('El cargo no pertenece a tu residencia.');
      }
      if (snap.data()['residenteId'] !== datos.residenteId) {
        throw new Error('El cargo seleccionado corresponde a otro residente.');
      }
      if (snap.data()['estado'] !== 'Pendiente') {
        throw new Error('El cargo ya no está pendiente.');
      }

      tx.set(pagoRef, {
        ...datos,
        monto: Number(datos.monto),
        residenteNombre,
        residenciaId: this.residenciaId,
        tipo: 'Pago',
        estado: 'Aplicado',
        concepto: String(snap.data()['concepto'] ?? ''),
        numeroRecibo: this.numeroRecibo(),
        creadoPorUid: usuario?.uid ?? '',
        creadoPorNombre: usuario?.nombre ?? '',
        createdAt: new Date().toISOString(),
      });
      tx.update(cargoRef, {
        estado: 'Pagado',
        updatedBy: usuario?.uid ?? '',
        updatedAt: new Date().toISOString(),
      });
    });
  }

  async anularCargo(id: string): Promise<void> {
    const snap = await getDoc(doc(db, 'cargosYPagos', id));
    if (!snap.exists() || snap.data()['residenciaId'] !== this.residenciaId) {
      throw new Error('El cargo no pertenece a tu residencia.');
    }
    await updateDoc(doc(db, 'cargosYPagos', id), {
      estado: 'Anulado',
      updatedBy: this.auth.usuario()?.uid ?? '',
      updatedAt: new Date().toISOString(),
    });
  }

  private numeroRecibo(): string {
    const fecha = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const sufijo = Date.now().toString(36).toUpperCase().slice(-5)
      + Math.random().toString(36).toUpperCase().slice(2, 5);
    return `REC-${fecha}-${sufijo}`;
  }
}
