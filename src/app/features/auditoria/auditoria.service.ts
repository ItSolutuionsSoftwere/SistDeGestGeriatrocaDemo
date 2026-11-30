import { Injectable, inject } from '@angular/core';
import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { AuditoriaEvento } from './auditoria.model';

@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly auth = inject(AuthService);

  async listar(): Promise<AuditoriaEvento[]> {
    const residenciaId = this.auth.residenciaId();
    if (!residenciaId) throw new Error('No hay una residencia asociada a la sesión.');
    const q = query(collection(db, 'auditoria'),
      where('residenciaId', '==', residenciaId),
      orderBy('fecha', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditoriaEvento);
  }
}
