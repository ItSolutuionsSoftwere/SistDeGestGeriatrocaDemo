import { Permiso } from '../../core/permissions/permisos';
import { Rol } from '../../core/models/usuario.model';

export interface UsuarioDoc {
  uid: string;
  residenciaId: string;
  nombre: string;
  email: string;
  usuario?: string;
  rol: Rol;
  activo: boolean;
  permisos?: Permiso[];
}

export interface DatosNuevoUsuario {
  nombre: string;
  email: string;
  usuario?: string;
  password: string;
  rol: Rol;
  permisos?: Permiso[];
}

export const ROLES: Rol[] = ['Administrador', 'Profesional', 'Cuidador', 'Administrativo', 'Familiar'];

export function emailValido(valor: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
}

export function passwordValida(valor: string): boolean {
  return valor.length >= 8;
}
