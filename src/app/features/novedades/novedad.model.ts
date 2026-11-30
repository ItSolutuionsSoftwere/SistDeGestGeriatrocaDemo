export type ClasificacionNovedad =
  | 'Asistencial'
  | 'Clínica'
  | 'Seguridad'
  | 'Instalaciones'
  | 'Personal'
  | 'Otra';

export type EstadoNovedad = 'Pendiente' | 'En seguimiento' | 'Resuelta';

export const CLASIFICACIONES_NOVEDAD: ClasificacionNovedad[] = [
  'Asistencial', 'Clínica', 'Seguridad', 'Instalaciones', 'Personal', 'Otra',
];

export const ESTADOS_NOVEDAD: EstadoNovedad[] = ['Pendiente', 'En seguimiento', 'Resuelta'];

export const MAX_ADJUNTOS_NOVEDAD = 5;

/** Archivo subido a Storage; la ruta siempre la construye el servicio desde el claim de residencia. */
export interface AdjuntoNovedad {
  path: string;
  url: string;
  nombre: string;
  contentType: string;
  size: number;
}

export interface Novedad {
  id: string;
  residenciaId: string;
  fecha: string;
  hora: string;
  titulo: string;
  clasificacion: ClasificacionNovedad;
  residenteId: string;
  residenteNombre: string;
  observaciones: string;
  responsableUid: string;
  responsableNombre: string;
  estado: EstadoNovedad;
  adjuntos: AdjuntoNovedad[];
  autorUid: string;
  autorNombre: string;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
}

/** La fecha, la hora, el autor y la residencia los fija el servicio, nunca el formulario. */
export type DatosNovedad = Pick<
  Novedad,
  'titulo' | 'clasificacion' | 'residenteId' | 'observaciones'
  | 'responsableUid' | 'responsableNombre' | 'estado' | 'adjuntos'
>;

export function validarNovedad(datos: DatosNovedad): string | null {
  if (!datos.titulo?.trim()) return 'El título de la novedad es requerido.';
  if (!CLASIFICACIONES_NOVEDAD.includes(datos.clasificacion)) return 'Seleccioná una clasificación válida.';
  if (!datos.observaciones?.trim()) return 'Las observaciones son requeridas.';
  if (!ESTADOS_NOVEDAD.includes(datos.estado)) return 'El estado de la novedad no es válido.';
  if (!Array.isArray(datos.adjuntos) || datos.adjuntos.length > MAX_ADJUNTOS_NOVEDAD) {
    return `Se pueden adjuntar hasta ${MAX_ADJUNTOS_NOVEDAD} archivos por novedad.`;
  }
  return null;
}

export function validarAdjunto(archivo: File): string | null {
  if (!archivo.type.startsWith('image/') && archivo.type !== 'application/pdf') {
    return 'Los adjuntos deben ser imágenes o documentos PDF.';
  }
  if (archivo.size > 10 * 1024 * 1024) return 'Cada archivo puede pesar hasta 10 MB.';
  return null;
}
