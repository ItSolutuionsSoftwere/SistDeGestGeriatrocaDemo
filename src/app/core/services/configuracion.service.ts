import { Injectable, inject } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { AuthService } from '../auth/auth.service';

export interface ConfiguracionResidencia {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  logoUrl: string;
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionService {
  private readonly auth = inject(AuthService);

  async obtener(): Promise<ConfiguracionResidencia> {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');

    const snap = await getDoc(doc(db, 'residencias', id));
    if (snap.exists() && snap.data()['residenciaId'] !== id) {
      throw new Error('La configuración no pertenece a tu residencia.');
    }
    const datos = snap.data() ?? {};

    return {
      id,
      nombre: String(datos['nombre'] ?? ''),
      telefono: String(datos['telefono'] ?? ''),
      email: String(datos['email'] ?? ''),
      logoUrl: String(datos['logoUrl'] ?? ''),
    };
  }

  async guardar(config: Omit<ConfiguracionResidencia, 'id'>): Promise<void> {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');

    await setDoc(
      doc(db, 'residencias', id),
      {
        ...config,
        residenciaId: id,
        updatedAt: serverTimestamp(),
        updatedBy: this.auth.usuario()?.uid ?? '',
      },
      { merge: true }
    );
  }
}
