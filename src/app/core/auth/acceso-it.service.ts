import { Injectable, inject } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../firebase';
import { AuthService } from './auth.service';

/** Alta de usuarios IT propios: la autoridad la valida la Cloud Function. */
@Injectable({ providedIn: 'root' })
export class AccesoITService {
  private readonly auth = inject(AuthService);

  async crearUsuarioIT(nombre: string, email: string, password: string): Promise<string> {
    if (!this.auth.esPersonalITs()) {
      throw new Error('Solo un usuario IT Solutions puede crear otro acceso IT.');
    }
    const callable = httpsCallable(functions, 'crearUsuarioIT');
    const resultado = await callable({ nombre, email, password });
    return String((resultado.data as { uid?: string }).uid ?? '');
  }
}
