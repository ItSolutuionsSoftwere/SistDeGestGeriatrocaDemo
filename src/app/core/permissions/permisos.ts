import { Rol } from '../models/usuario.model';

export type Permiso =
  | 'dashboard.ver'
  | 'residentes.ver' | 'residentes.editar'
  | 'habitaciones.ver' | 'habitaciones.editar'
  | 'personal.ver' | 'personal.editar'
  | 'cuidados.ver' | 'cuidados.editar'
  | 'medicamentos.ver' | 'medicamentos.editar' | 'medicamentos.administrar'
  | 'administracion.ver' | 'administracion.editar'
  | 'reportes.ver'
  | 'configuracion.ver' | 'configuracion.editar'
  | 'usuarios.ver' | 'usuarios.editar';

export const TODOS: Permiso[] = [
  'dashboard.ver',
  'residentes.ver', 'residentes.editar',
  'habitaciones.ver', 'habitaciones.editar',
  'personal.ver', 'personal.editar',
  'cuidados.ver', 'cuidados.editar',
  'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
  'administracion.ver', 'administracion.editar',
  'reportes.ver',
  'configuracion.ver', 'configuracion.editar',
  'usuarios.ver', 'usuarios.editar',
];

export const PERMISOS_POR_ROL: Record<Rol, Permiso[]> = {
  Administrador: [...TODOS],
  Profesional: [
    'dashboard.ver', 'residentes.ver',
    'cuidados.ver', 'cuidados.editar',
    'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
    'reportes.ver',
  ],
  Cuidador: [
    'dashboard.ver', 'residentes.ver',
    'cuidados.ver', 'cuidados.editar',
    'medicamentos.ver', 'medicamentos.administrar',
  ],
  Administrativo: [
    'dashboard.ver', 'residentes.ver', 'residentes.editar',
    'habitaciones.ver', 'habitaciones.editar',
    'personal.ver', 'personal.editar',
    'administracion.ver', 'administracion.editar',
    'reportes.ver', 'configuracion.ver',
  ],
};

export function permisosPorRol(rol: Rol): Permiso[] {
  return [...(PERMISOS_POR_ROL[rol] ?? [])];
}

export function tienePermiso(permisos: Permiso[], permiso: Permiso): boolean {
  return permisos.includes(permiso);
}
