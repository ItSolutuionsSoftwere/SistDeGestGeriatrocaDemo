import { Injectable, inject } from '@angular/core';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { DatosCuidado, RegistroCuidado } from './cuidado.model';

@Injectable({ providedIn: 'root' })
export class CuidadosService {
  private readonly auth = inject(AuthService);

  private get residenciaId(): string {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    return id;
  }

  /** Trae solo los registros de la residencia; los filtros se aplican en memoria para no exigir índices compuestos. */
  async listar(): Promise<RegistroCuidado[]> {
    const q = query(collection(db, 'registrosCuidados'), where('residenciaId', '==', this.residenciaId));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as RegistroCuidado);
    return items.sort((a, b) =>
      b.fecha.localeCompare(a.fecha) || b.createdAt.localeCompare(a.createdAt));
  }

  async crear(datos: DatosCuidado, residenteNombre: string): Promise<void> {
    const usuario = this.auth.usuario();
    await addDoc(collection(db, 'registrosCuidados'), {
      ...datos,
      residenciaId: this.residenciaId,
      residenteNombre,
      autorUid: usuario?.uid ?? '',
      autorNombre: usuario?.nombre ?? '',
      createdAt: new Date().toISOString(),
    });
  }
}
