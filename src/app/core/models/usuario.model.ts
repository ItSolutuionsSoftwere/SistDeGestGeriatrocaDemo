import { Permiso } from '../permissions/permisos';

export type Rol = 'Administrador' | 'Profesional' | 'Cuidador' | 'Administrativo';

export const ROLES: readonly Rol[] = ['Administrador', 'Profesional', 'Cuidador', 'Administrativo'];

/** Datos de la sesión. Nunca se usa localStorage como autoridad de permisos. */
export interface UsuarioSesion {
  uid: string;
  nombre: string;
  email: string;
  residenciaId: string;
  rol: Rol;
  permisos: Permiso[];
  /** true solo para personal interno de IT Solutions; habilita el control interno. */
  itSolutions: boolean;
  /** Único desarrollador/responsable del sistema: habilita el módulo de horas. */
  desarrollador: boolean;
}
