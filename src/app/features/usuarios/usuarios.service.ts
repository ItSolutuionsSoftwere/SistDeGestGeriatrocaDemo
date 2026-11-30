import { Injectable, inject } from '@angular/core';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../../firebase';
import { AuthService } from '../../core/auth/auth.service';
import { normalizarErrorFuncion } from '../../core/firebase-errores';
import { Rol } from '../../core/models/usuario.model';
import { Permiso } from '../../core/permissions/permisos';
import { DatosNuevoUsuario, UsuarioDoc } from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly auth = inject(AuthService);

  async listar(): Promise<UsuarioDoc[]> {
    const residenciaId = this.auth.residenciaId();
    if (!residenciaId) throw new Error('No hay una residencia asociada a la sesión.');

    const q = query(collection(db, 'usuarios'), where('residenciaId', '==', residenciaId));
    const snap = await getDocs(q);
    const usuarios = snap.docs.map((doc) => ({ uid: doc.id, ...doc.data() }) as UsuarioDoc);
    return usuarios.sort((a, b) => a.nombre.localeCompare(b.nombre));
  }

  async crear(datos: DatosNuevoUsuario): Promise<void> {
    try {
      await httpsCallable(functions, 'crearUsuario')(datos);
    } catch (error) {
      throw normalizarErrorFuncion(error, 'Alta de usuario');
    }
  }

  async actualizar(
    uid: string,
    cambios: {
      nombre: string; usuario?: string; email?: string; password?: string;
      rol: Rol; activo: boolean; permisos: Permiso[];
    }
  ): Promise<void> {
    try {
      await httpsCallable(functions, 'actualizarUsuario')({ uid, ...cambios });
    } catch (error) {
      throw normalizarErrorFuncion(error, 'Actualización de usuario');
    }
  }

  /** Eliminar usuario server-side. Solo administrador; no se elimina la propia sesión. */
  async eliminar(uid: string): Promise<void> {
    try {
      await httpsCallable(functions, 'eliminarUsuario')({ uid });
    } catch (error) {
      throw normalizarErrorFuncion(error, 'Baja de usuario');
    }
  }
}
