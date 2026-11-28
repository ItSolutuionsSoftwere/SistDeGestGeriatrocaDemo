export type RolInterno = 'Medicina' | 'Enfermería' | 'Cuidado' | 'Administración' | 'Mantenimiento' | 'Otro';
export type EstadoPersonal = 'Activo' | 'Inactivo' | 'De licencia';
export type TipoTurno = 'Mañana' | 'Tarde' | 'Noche';
export type EstadoLicencia = 'Solicitada' | 'Aprobada' | 'Rechazada';
export type TipoLicencia = 'Vacaciones' | 'Enfermedad' | 'Particular' | 'Otro';

export const ROLES_INTERNOS: RolInterno[] = [
  'Medicina', 'Enfermería', 'Cuidado', 'Administración', 'Mantenimiento', 'Otro',
];
export const ESTADOS_PERSONAL: EstadoPersonal[] = ['Activo', 'Inactivo', 'De licencia'];
export const TIPOS_TURNO: TipoTurno[] = ['Mañana', 'Tarde', 'Noche'];
export const TIPOS_LICENCIA: TipoLicencia[] = ['Vacaciones', 'Enfermedad', 'Particular', 'Otro'];
export const ESTADOS_LICENCIA: EstadoLicencia[] = ['Solicitada', 'Aprobada', 'Rechazada'];

export interface Personal {
  id: string;
  residenciaId: string;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  telefono: string;
  rolInterno: RolInterno;
  estado: EstadoPersonal;
  fechaIngreso: string;
  notas: string;
}

export interface Turno {
  id: string;
  residenciaId: string;
  personalId: string;
  fecha: string;
  tipo: TipoTurno;
  horaInicio: string;
  horaFin: string;
  notas: string;
}

export interface Licencia {
  id: string;
  residenciaId: string;
  personalId: string;
  tipo: TipoLicencia;
  fechaDesde: string;
  fechaHasta: string;
  motivo: string;
  estado: EstadoLicencia;
}

export type DatosPersonal = Omit<Personal, 'id' | 'residenciaId'>;
export type DatosTurno = Omit<Turno, 'id' | 'residenciaId' | 'personalId'>;
export type DatosLicencia = Omit<Licencia, 'id' | 'residenciaId' | 'personalId'>;

export function validarPersonal(datos: DatosPersonal): string | null {
  if (!datos.nombre?.trim()) return 'El nombre es requerido.';
  if (!datos.apellido?.trim()) return 'El apellido es requerido.';
  if (!datos.rolInterno) return 'El rol interno es requerido.';
  if (!datos.fechaIngreso) return 'La fecha de ingreso es requerida.';
  if (datos.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) {
    return 'El email no es válido.';
  }
  return null;
}

export function validarTurno(datos: DatosTurno): string | null {
  if (!datos.fecha) return 'La fecha del turno es requerida.';
  if (!datos.tipo) return 'El tipo de turno es requerido.';
  if (!datos.horaInicio || !datos.horaFin) return 'Las horas de inicio y fin son requeridas.';
  if (datos.horaFin <= datos.horaInicio) return 'La hora de fin debe ser posterior al inicio.';
  return null;
}

export function validarLicencia(datos: DatosLicencia): string | null {
  if (!datos.tipo) return 'El tipo de licencia es requerido.';
  if (!datos.fechaDesde || !datos.fechaHasta) return 'Las fechas son requeridas.';
  if (datos.fechaHasta < datos.fechaDesde) return 'La fecha de fin no puede ser anterior al inicio.';
  if (!datos.motivo?.trim()) return 'El motivo es requerido.';
  return null;
}
