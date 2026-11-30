export type TipoIncidente =
  | 'Caída'
  | 'Golpe'
  | 'Lesión'
  | 'Descompensación'
  | 'Emergencia'
  | 'Cambio de comportamiento'
  | 'Salida no programada'
  | 'Otro';

export type PrioridadIncidente = 'Baja' | 'Media' | 'Alta' | 'Crítica';
export type EstadoIncidente = 'Abierto' | 'En seguimiento' | 'Cerrado';

export const TIPOS_INCIDENTE: TipoIncidente[] = [
  'Caída', 'Golpe', 'Lesión', 'Descompensación', 'Emergencia',
  'Cambio de comportamiento', 'Salida no programada', 'Otro',
];
export const PRIORIDADES_INCIDENTE: PrioridadIncidente[] = ['Baja', 'Media', 'Alta', 'Crítica'];
export const ESTADOS_INCIDENTE: EstadoIncidente[] = ['Abierto', 'En seguimiento', 'Cerrado'];

export interface CorreccionIncidente {
  fecha: string;
  usuarioUid: string;
  usuarioNombre: string;
  campo: string;
  antes: string;
  despues: string;
}

export interface Incidente {
  id: string;
  codigo: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  fecha: string;
  hora: string;
  lugar: string;
  tipo: TipoIncidente;
  descripcion: string;
  intervinientes: string[];
  testigos: string;
  medidasTomadas: string;
  familiaresNotificados: boolean;
  familiaresDetalle: string;
  familiaresNotificadoPor: string;
  familiaresNotificadoEn: string;
  profesionalUid: string;
  profesionalNombre: string;
  derivacionMedica: boolean;
  derivacionDetalle: string;
  derivacionDestino: string;
  seguimiento: string;
  prioridad: PrioridadIncidente;
  estado: EstadoIncidente;
  notificacionesEnviadas: boolean;
  correcciones: CorreccionIncidente[];
  autorUid: string;
  autorNombre: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

/** Los datos clínicos los completa el formulario; código, autor, fecha de carga y correcciones los fija el servicio. */
export type DatosIncidente = Pick<
  Incidente,
  | 'residenteId' | 'residenteNombre' | 'fecha' | 'hora' | 'lugar' | 'tipo' | 'descripcion'
  | 'intervinientes' | 'testigos' | 'medidasTomadas' | 'familiaresNotificados'
  | 'familiaresDetalle' | 'profesionalUid' | 'profesionalNombre' | 'derivacionMedica'
  | 'derivacionDetalle' | 'derivacionDestino' | 'seguimiento' | 'prioridad' | 'estado'
>;

export function validarIncidente(datos: DatosIncidente): string | null {
  if (!datos.residenteId) return 'Seleccioná el residente involucrado.';
  if (!TIPOS_INCIDENTE.includes(datos.tipo)) return 'Seleccioná un tipo de incidente válido.';
  if (!PRIORIDADES_INCIDENTE.includes(datos.prioridad)) return 'Seleccioná una prioridad válida.';
  if (!ESTADOS_INCIDENTE.includes(datos.estado)) return 'Seleccioná un estado válido.';
  if (!datos.fecha || !datos.hora) return 'La fecha y la hora del incidente son requeridas.';
  if (!datos.lugar?.trim()) return 'El lugar es requerido.';
  if (!datos.descripcion?.trim()) return 'La descripción es requerida.';
  if (!datos.medidasTomadas?.trim()) return 'Las medidas tomadas son requeridas.';
  if (!Array.isArray(datos.intervinientes)) return 'El personal interviniente no es válido.';
  if (datos.derivacionMedica && !datos.derivacionDetalle?.trim()) {
    return 'Indicá el detalle de la derivación médica.';
  }
  if (datos.familiaresNotificados && !datos.familiaresDetalle?.trim()) {
    return 'Indicá qué se comunicó a la familia.';
  }
  return null;
}

export const DISCLAIMER_INCIDENTES =
  'Este registro facilita el registro y seguimiento, sin sustituir los protocolos institucionales '
  + 'ni las decisiones profesionales.';
