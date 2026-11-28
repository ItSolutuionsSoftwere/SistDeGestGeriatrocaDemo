export type EstadoHabitacion = 'Disponible' | 'Ocupada' | 'Mantenimiento';
export type EstadoCama = 'Libre' | 'Ocupada' | 'Mantenimiento';

export const ESTADOS_HABITACION: EstadoHabitacion[] = ['Disponible', 'Ocupada', 'Mantenimiento'];
export const ESTADOS_CAMA: EstadoCama[] = ['Libre', 'Ocupada', 'Mantenimiento'];

export interface Habitacion {
  id: string;
  residenciaId: string;
  numero: string;
  capacidad: number;
  estado: EstadoHabitacion;
  notas: string;
}

export interface Cama {
  id: string;
  residenciaId: string;
  habitacionId: string;
  numero: string;
  estado: EstadoCama;
  residenteId: string;
  fechaAsignacion: string;
}

export type DatosHabitacion = Omit<Habitacion, 'id' | 'residenciaId'>;
export type DatosCama = Omit<Cama, 'id' | 'residenciaId' | 'habitacionId'>;

export function validarHabitacion(datos: DatosHabitacion): string | null {
  if (!datos.numero?.trim()) return 'El número de habitación es requerido.';
  if (!Number.isInteger(Number(datos.capacidad)) || Number(datos.capacidad) < 1) {
    return 'La capacidad debe ser un número entero mayor a cero.';
  }
  return null;
}

export function validarCama(datos: DatosCama): string | null {
  if (!datos.numero?.trim()) return 'El número de cama es requerido.';
  return null;
}
