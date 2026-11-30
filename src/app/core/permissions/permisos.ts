import { Rol } from '../models/usuario.model';

export type Permiso =
  | 'dashboard.ver'
  | 'residentes.ver' | 'residentes.editar'
  | 'habitaciones.ver' | 'habitaciones.editar'
  | 'personal.ver' | 'personal.editar'
  | 'cuidados.ver' | 'cuidados.editar'
  | 'planes.ver' | 'planes.editar' | 'planes.validar'
  | 'medicamentos.ver' | 'medicamentos.editar' | 'medicamentos.administrar'
  | 'administracion.ver' | 'administracion.editar'
  | 'novedades.ver' | 'novedades.editar'
  | 'agenda.ver' | 'agenda.editar'
  | 'documentos.ver' | 'documentos.editar' | 'documentos.administrar'
  | 'incidentes.ver' | 'incidentes.editar'
  | 'turnos.entregar' | 'turnos.recibir'
  | 'reportes.ver'
  | 'configuracion.ver' | 'configuracion.editar'
  | 'usuarios.ver' | 'usuarios.editar'
  | 'portal-familiares.admin'
  | 'auditoria.ver';

export const TODOS: Permiso[] = [
  'dashboard.ver',
  'residentes.ver', 'residentes.editar',
  'habitaciones.ver', 'habitaciones.editar',
  'personal.ver', 'personal.editar',
  'cuidados.ver', 'cuidados.editar',
  'planes.ver', 'planes.editar', 'planes.validar',
  'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
  'administracion.ver', 'administracion.editar',
  'novedades.ver', 'novedades.editar',
  'agenda.ver', 'agenda.editar',
  'documentos.ver', 'documentos.editar', 'documentos.administrar',
  'incidentes.ver', 'incidentes.editar',
  'turnos.entregar', 'turnos.recibir',
  'reportes.ver',
  'configuracion.ver', 'configuracion.editar',
  'usuarios.ver', 'usuarios.editar',
  'portal-familiares.admin',
  'auditoria.ver',
];

export const PERMISOS_POR_ROL: Record<Rol, Permiso[]> = {
  Administrador: [...TODOS],
  Profesional: [
    'dashboard.ver', 'residentes.ver',
    'cuidados.ver', 'cuidados.editar',
    'planes.ver', 'planes.editar', 'planes.validar',
    'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
    'novedades.ver', 'novedades.editar', 'agenda.ver', 'agenda.editar',
    'documentos.ver', 'documentos.editar', 'documentos.administrar',
    'incidentes.ver', 'incidentes.editar', 'turnos.entregar', 'turnos.recibir',
    'reportes.ver',
  ],
  Cuidador: [
    'dashboard.ver', 'residentes.ver',
    'cuidados.ver', 'cuidados.editar',
    'planes.ver',
    'medicamentos.ver', 'medicamentos.administrar',
    'novedades.ver', 'novedades.editar', 'agenda.ver', 'agenda.editar',
    'documentos.ver', 'documentos.editar',
    'incidentes.ver', 'incidentes.editar', 'turnos.entregar', 'turnos.recibir',
  ],
  Administrativo: [
    'dashboard.ver', 'residentes.ver', 'residentes.editar',
    'habitaciones.ver', 'habitaciones.editar',
    'personal.ver', 'personal.editar',
    'administracion.ver', 'administracion.editar',
    'planes.ver',
    'novedades.ver', 'novedades.editar', 'agenda.ver', 'agenda.editar',
    'documentos.ver', 'documentos.editar', 'documentos.administrar',
    'incidentes.ver', 'incidentes.editar', 'turnos.entregar', 'turnos.recibir',
    'reportes.ver', 'configuracion.ver',
  ],
  Familiar: [],
};

export function permisosPorRol(rol: Rol): Permiso[] {
  return [...(PERMISOS_POR_ROL[rol] ?? [])];
}

export function tienePermiso(permisos: Permiso[], permiso: Permiso): boolean {
  return permisos.includes(permiso);
}
