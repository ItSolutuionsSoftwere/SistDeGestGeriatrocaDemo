export type ViaMedicacion = 'Oral' | 'Sublingual' | 'Tópica' | 'Inhalada' | 'Inyectable' | 'Otra';

export const VIAS_MEDICACION: ViaMedicacion[] = [
  'Oral', 'Sublingual', 'Tópica', 'Inhalada', 'Inyectable', 'Otra',
];

export interface IndicacionMedicacion {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  medicamento: string;
  dosis: string;
  via: ViaMedicacion;
  frecuencia: string;
  horarios: string[];
  fechaInicio: string;
  fechaFin: string;
  observaciones: string;
  activa: boolean;
  indicadoPorUid: string;
  indicadoPorNombre: string;
  createdAt: string;
}

/** La indicación clínica se escribe tal cual la carga el profesional: sin cálculos automáticos. */
export type DatosIndicacion = Pick<
  IndicacionMedicacion,
  'residenteId' | 'medicamento' | 'dosis' | 'via' | 'frecuencia' | 'horarios' |
  'fechaInicio' | 'fechaFin' | 'observaciones'
>;

export interface AdministracionMedicacion {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  indicacionId: string;
  medicamento: string;
  dosis: string;
  horarioProgramado: string;
  fechaAdministracion: string;
  observaciones: string;
  confirmado: boolean;
  confirmadoPor: string;
  confirmadoPorNombre: string;
  administradoPorUid: string;
  administradoPorNombre: string;
  createdAt: string;
}

export type DatosAdministracion = Pick<
  AdministracionMedicacion,
  'residenteId' | 'residenteNombre' | 'indicacionId' | 'medicamento' | 'dosis' |
  'horarioProgramado' | 'fechaAdministracion' | 'observaciones'
>;

export function validarIndicacion(datos: DatosIndicacion): string | null {
  if (!datos.residenteId) return 'Seleccioná un residente.';
  if (!datos.medicamento?.trim()) return 'El medicamento es requerido.';
  if (!datos.dosis?.trim()) return 'La dosis es requerida (texto libre, sin cálculos).';
  if (!datos.via) return 'La vía de administración es requerida.';
  if (!datos.frecuencia?.trim()) return 'La frecuencia es requerida.';
  if (!datos.horarios.length) return 'Ingresá al menos un horario.';
  if (datos.horarios.some((h) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(h))) {
    return 'Los horarios deben tener formato HH:mm.';
  }
  if (!datos.fechaInicio) return 'La fecha de inicio es requerida.';
  if (datos.fechaFin && datos.fechaFin < datos.fechaInicio) {
    return 'La fecha de fin no puede ser anterior al inicio.';
  }
  return null;
}

export function validarAdministracion(datos: DatosAdministracion): string | null {
  if (!datos.indicacionId) return 'Seleccioná una indicación.';
  if (!datos.horarioProgramado) return 'Seleccioná el horario programado.';
  if (!datos.fechaAdministracion) return 'La fecha y hora de administración son requeridas.';
  return null;
}
