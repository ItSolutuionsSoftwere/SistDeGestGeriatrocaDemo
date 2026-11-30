export type TipoCuidado = 'Control diario' | 'Higiene' | 'Alimentación' | 'Movilidad' | 'Constantes' | 'Incidente';
export type TurnoCuidado = 'Mañana' | 'Tarde' | 'Noche';

export const TIPOS_CUIDADO: TipoCuidado[] = [
  'Control diario', 'Higiene', 'Alimentación', 'Movilidad', 'Constantes', 'Incidente',
];
export const TURNOS_CUIDADO: TurnoCuidado[] = ['Mañana', 'Tarde', 'Noche'];

export interface RegistroCuidado {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  tipo: TipoCuidado;
  fecha: string;
  turno: TurnoCuidado;
  observaciones: string;
  evolucion: string;
  autorUid: string;
  autorNombre: string;
  createdAt: string;
  /** Vínculo opcional con un plan de atención individual. */
  origen?: string;
  planId?: string;
  planActividadId?: string;
}

/** El autor, la fecha de carga y la residencia los fija el servicio, nunca el formulario. */
export type DatosCuidado = Pick<
  RegistroCuidado,
  'residenteId' | 'tipo' | 'fecha' | 'turno' | 'observaciones' | 'evolucion'
> & { origen?: string; planId?: string; planActividadId?: string };

export function validarCuidado(datos: DatosCuidado): string | null {
  if (!datos.residenteId) return 'Seleccioná un residente.';
  if (!datos.tipo) return 'El tipo de cuidado es requerido.';
  if (!datos.fecha) return 'La fecha es requerida.';
  if (!datos.turno) return 'El turno es requerido.';
  if (!datos.observaciones?.trim()) return 'Las observaciones son requeridas.';
  return null;
}
