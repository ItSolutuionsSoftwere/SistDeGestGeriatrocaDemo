export type TipoActividad =
  | 'Consulta médica'
  | 'Control periódico'
  | 'Medicación programada'
  | 'Visita'
  | 'Actividad recreativa'
  | 'Reunión'
  | 'Vencimiento documental'
  | 'Mantenimiento'
  | 'Tarea administrativa'
  | 'Otra';

export type EstadoAlerta = 'Pendiente' | 'Próxima a vencer' | 'Vencida' | 'Urgente' | 'Completada';

export const TIPOS_ACTIVIDAD: TipoActividad[] = [
  'Consulta médica', 'Control periódico', 'Medicación programada', 'Visita',
  'Actividad recreativa', 'Reunión', 'Vencimiento documental', 'Mantenimiento',
  'Tarea administrativa', 'Otra',
];

export const ESTADOS_ALERTA: EstadoAlerta[] = [
  'Pendiente', 'Próxima a vencer', 'Vencida', 'Urgente', 'Completada',
];

export interface EscaladoAlerta {
  nivel: number;
  fecha: string;
  usuarioUid: string;
  usuarioNombre: string;
  motivo: string;
  destinatarios: string[];
}

export interface Actividad {
  id: string;
  residenciaId: string;
  titulo: string;
  tipo: TipoActividad;
  fecha: string;
  hora: string;
  descripcion: string;
  residenteId: string;
  residenteNombre: string;
  responsableUid: string;
  responsableNombre: string;
  diasAnticipacion: number;
  estadoAlerta: EstadoAlerta;
  escaladoNivel: number;
  historialEscalado: EscaladoAlerta[];
  completadaEn: string;
  completadaPor: string;
  completadaPorNombre: string;
  observacionesFinalizacion: string;
  autorUid: string;
  autorNombre: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  /** Vínculo opcional con un plan de atención individual. */
  origenPlanId?: string;
  planActividadId?: string;
}

/** La fecha, la hora y el autor de carga los fija el servicio; el resto lo completa el formulario. */
export type DatosActividad = Pick<
  Actividad,
  | 'titulo' | 'tipo' | 'fecha' | 'hora' | 'descripcion' | 'residenteId' | 'residenteNombre'
  | 'responsableUid' | 'responsableNombre' | 'diasAnticipacion' | 'estadoAlerta'
>;

export function hoyLocal(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** Estado calculado a partir de la fecha programada y la anticipación configurada. */
export function estadoPorFecha(fecha: string, diasAnticipacion: number, hoy = hoyLocal()): EstadoAlerta {
  if (!fecha) return 'Pendiente';
  const inicio = Date.parse(`${fecha}T00:00:00`);
  const referencia = Date.parse(`${hoy}T00:00:00`);
  const dias = Math.round((inicio - referencia) / 86400000);
  if (dias < 0) return 'Vencida';
  if (dias <= diasAnticipacion) return 'Próxima a vencer';
  return 'Pendiente';
}

/** Estado que se muestra: Urgente y Completada son manuales; el resto se recalcula. */
export function estadoVisible(actividad: Actividad, hoy = hoyLocal()): EstadoAlerta {
  if (actividad.estadoAlerta === 'Urgente' || actividad.estadoAlerta === 'Completada') {
    return actividad.estadoAlerta;
  }
  return estadoPorFecha(actividad.fecha, actividad.diasAnticipacion, hoy);
}

export function enSemana(fecha: string, referencia: string): boolean {
  const inicio = new Date(`${referencia}T00:00:00`);
  const dia = inicio.getDay();
  inicio.setDate(inicio.getDate() - (dia === 0 ? 6 : dia - 1));
  const fin = new Date(inicio);
  fin.setDate(fin.getDate() + 6);
  const destino = Date.parse(`${fecha}T00:00:00`);
  return destino >= inicio.getTime() && destino <= fin.getTime();
}

export function enMes(fecha: string, referencia: string): boolean {
  return fecha.slice(0, 7) === referencia.slice(0, 7);
}

export function validarActividad(datos: DatosActividad): string | null {
  if (!datos.titulo?.trim()) return 'El título de la actividad es requerido.';
  if (!TIPOS_ACTIVIDAD.includes(datos.tipo)) return 'Seleccioná un tipo de actividad válido.';
  if (!datos.fecha) return 'La fecha es requerida.';
  if (!/^\d{2}:\d{2}$/.test(datos.hora)) return 'La hora es requerida.';
  if (!ESTADOS_ALERTA.includes(datos.estadoAlerta)) return 'El estado de alerta no es válido.';
  if (!Number.isFinite(datos.diasAnticipacion) || datos.diasAnticipacion < 0 || datos.diasAnticipacion > 90) {
    return 'La anticipación debe estar entre 0 y 90 días.';
  }
  return null;
}
