export type EstadoResidente = 'Activo' | 'Inactivo' | 'Egresado';

export const ESTADOS_RESIDENTE: EstadoResidente[] = ['Activo', 'Inactivo', 'Egresado'];

export interface Residente {
  id: string;
  residenciaId: string;
  nombre: string;
  apellido: string;
  dni: string;
  fechaNacimiento: string;
  estado: EstadoResidente;
  fechaIngreso: string;
  fechaEgreso: string;
  habitacionId: string;
  observaciones: string;
}

export interface Contacto {
  id: string;
  residenciaId: string;
  residenteId: string;
  nombre: string;
  vinculo: string;
  telefono: string;
  email: string;
}

export type DatosResidente = Omit<Residente, 'id' | 'residenciaId'>;
export type DatosContacto = Omit<Contacto, 'id' | 'residenciaId' | 'residenteId'>;

export function validarResidente(datos: DatosResidente): string | null {
  if (!datos.nombre?.trim()) return 'El nombre es requerido.';
  if (!datos.apellido?.trim()) return 'El apellido es requerido.';
  if (!datos.fechaIngreso) return 'La fecha de ingreso es requerida.';
  if (datos.fechaEgreso && datos.fechaEgreso < datos.fechaIngreso) {
    return 'La fecha de egreso no puede ser anterior al ingreso.';
  }
  return null;
}

export function validarContacto(datos: DatosContacto): string | null {
  if (!datos.nombre?.trim()) return 'El nombre del contacto es requerido.';
  if (!datos.vinculo?.trim()) return 'El vínculo es requerido.';
  if (!datos.telefono?.trim() && !datos.email?.trim()) {
    return 'Ingresá un teléfono o un email de contacto.';
  }
  if (datos.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.email.trim())) {
    return 'El email no es válido.';
  }
  return null;
}
