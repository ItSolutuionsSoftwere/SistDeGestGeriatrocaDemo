import { Injectable, inject } from '@angular/core';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { Rol } from '../../core/models/usuario.model';
import { Permiso } from '../../core/permissions/permisos';
import { DatosNuevoUsuario, UsuarioDoc } from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly auth = inject(AuthService);

  async listar(): Promise<UsuarioDoc[]> {
    const residenciaId = this.auth.residenciaId();
    if (!residenciaId) throw new Error('No hay una residencia asociada a la sesión.');

    const q = query(
      collection(db, 'usuarios'),
      where('residenciaId', '==', residenciaId),
      orderBy('nombre')
    );
    const snap = await getDocs(q);
    return snap.docs.map((doc) => ({ uid: doc.id, ...doc.data() }) as UsuarioDoc);
  }

  async crear(datos: DatosNuevoUsuario): Promise<void> {
    await httpsCallable(functions, 'crearUsuario')(datos);
  }

  async actualizar(
    uid: string,
    cambios: { rol: Rol; activo: boolean; permisos: Permiso[] }
  ): Promise<void> {
    await httpsCallable(functions, 'actualizarUsuario')({ uid, ...cambios });
  }
}
