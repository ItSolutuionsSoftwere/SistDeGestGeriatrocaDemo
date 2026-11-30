export type TipoDocumento =
  | 'Legajo digital'
  | 'Contrato'
  | 'Autorización'
  | 'Consentimiento informado'
  | 'Documentación de ingreso'
  | 'Documentación médica'
  | 'Certificado'
  | 'Documentación de familiar responsable'
  | 'Documentación del personal'
  | 'Otro';

export type ClasificacionDocumento =
  | 'Sanitario'
  | 'Legal'
  | 'Administrativo'
  | 'Personal'
  | 'Familiar'
  | 'Otro';

export type EstadoDocumento =
  | 'Vigente'
  | 'Pendiente revisión'
  | 'Aceptado'
  | 'Vencido'
  | 'Sustituido'
  | 'Inactivo';

export type NivelAccesoDocumento = 'Público' | 'Interno' | 'Restringido' | 'Confidencial';

export type SujetoDocumentoTipo = 'residente' | 'personal' | 'familiar' | 'institucional' | 'otro';

export type TipoAceptacion = 'Aceptación' | 'Conformidad';

export const TIPOS_DOCUMENTO: TipoDocumento[] = [
  'Legajo digital', 'Contrato', 'Autorización', 'Consentimiento informado',
  'Documentación de ingreso', 'Documentación médica', 'Certificado',
  'Documentación de familiar responsable', 'Documentación del personal', 'Otro',
];
export const CLASIFICACIONES_DOCUMENTO: ClasificacionDocumento[] = [
  'Sanitario', 'Legal', 'Administrativo', 'Personal', 'Familiar', 'Otro',
];
export const ESTADOS_DOCUMENTO: EstadoDocumento[] = [
  'Vigente', 'Pendiente revisión', 'Aceptado', 'Vencido', 'Sustituido', 'Inactivo',
];
export const NIVELES_ACCESO: NivelAccesoDocumento[] = [
  'Público', 'Interno', 'Restringido', 'Confidencial',
];
export const SUJETOS_DOCUMENTO: { value: SujetoDocumentoTipo; label: string }[] = [
  { value: 'residente', label: 'Residente' },
  { value: 'personal', label: 'Personal' },
  { value: 'familiar', label: 'Familiar responsable' },
  { value: 'institucional', label: 'Institucional' },
  { value: 'otro', label: 'Otro' },
];
export const MAX_ADJUNTOS_DOCUMENTO = 5;

export interface AdjuntoDocumento {
  path: string;
  url: string;
  nombre: string;
  contentType: string;
  size: number;
}

export interface HistorialDocumento {
  version: number;
  fecha: string;
  usuarioUid: string;
  usuarioNombre: string;
  accion: string;
  detalle: string;
}

export interface AceptacionDocumento {
  tipo: TipoAceptacion;
  usuarioUid: string;
  usuarioNombre: string;
  rol: string;
  fecha: string;
  observaciones: string;
}

export interface Documento {
  id: string;
  residenciaId: string;
  titulo: string;
  tipoDocumento: TipoDocumento;
  clasificacion: ClasificacionDocumento;
  sujetoTipo: SujetoDocumentoTipo;
  sujetoId: string;
  sujetoNombre: string;
  responsableUid: string;
  responsableNombre: string;
  cargadoPorUid: string;
  cargadoPorNombre: string;
  fechaCarga: string;
  fechaDocumento: string;
  fechaVencimiento: string;
  diasAnticipacion: number;
  estado: EstadoDocumento;
  nivelAcceso: NivelAccesoDocumento;
  adjuntos: AdjuntoDocumento[];
  numeroVersion: number;
  historial: HistorialDocumento[];
  requiereAceptacion: boolean;
  aceptaciones: AceptacionDocumento[];
  alertaVencimientoEnviada: boolean;
  ultimaModificacion: string;
  modificadoPorUid: string;
  modificadoPorNombre: string;
}

export type DatosDocumento = Pick<
  Documento,
  | 'titulo' | 'tipoDocumento' | 'clasificacion' | 'sujetoTipo' | 'sujetoId' | 'sujetoNombre'
  | 'responsableUid' | 'responsableNombre' | 'fechaDocumento' | 'fechaVencimiento'
  | 'diasAnticipacion' | 'estado' | 'nivelAcceso' | 'adjuntos' | 'requiereAceptacion'
>;

export type CambiosDocumento = Partial<Pick<
  Documento,
  | 'titulo' | 'tipoDocumento' | 'clasificacion' | 'sujetoNombre' | 'responsableUid' | 'responsableNombre'
  | 'fechaDocumento' | 'fechaVencimiento' | 'diasAnticipacion' | 'estado' | 'nivelAcceso' | 'requiereAceptacion'
>>;

export type EstadoVencimiento = 'Sin vencimiento' | 'Vigente' | 'Próximo a vencer' | 'Vencido';

export function hoyIso(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function estadoVencimiento(doc: Pick<Documento, 'fechaVencimiento' | 'diasAnticipacion' | 'estado'>, hoy = hoyIso()): EstadoVencimiento {
  if (!doc.fechaVencimiento) return 'Sin vencimiento';
  if (doc.estado === 'Inactivo' || doc.estado === 'Sustituido') return 'Vigente';
  const inicio = Date.parse(`${doc.fechaVencimiento}T00:00:00`);
  const referencia = Date.parse(`${hoy}T00:00:00`);
  const dias = Math.round((inicio - referencia) / 86400000);
  if (dias < 0) return 'Vencido';
  if (dias <= (doc.diasAnticipacion || 0)) return 'Próximo a vencer';
  return 'Vigente';
}

export function validarDocumento(datos: DatosDocumento): string | null {
  if (!datos.titulo?.trim()) return 'El título es requerido.';
  if (!TIPOS_DOCUMENTO.includes(datos.tipoDocumento)) return 'Tipo de documento inválido.';
  if (!CLASIFICACIONES_DOCUMENTO.includes(datos.clasificacion)) return 'Clasificación inválida.';
  if (!ESTADOS_DOCUMENTO.includes(datos.estado)) return 'Estado inválido.';
  if (!NIVELES_ACCESO.includes(datos.nivelAcceso)) return 'Nivel de acceso inválido.';
  if (!Number.isFinite(datos.diasAnticipacion) || datos.diasAnticipacion < 0 || datos.diasAnticipacion > 90) {
    return 'La anticipación debe estar entre 0 y 90 días.';
  }
  if (datos.sujetoTipo === 'residente' && !datos.sujetoId) return 'Seleccioná el residente.';
  if (datos.sujetoTipo === 'personal' && !datos.sujetoId) return 'Seleccioná el personal.';
  if (!Array.isArray(datos.adjuntos) || datos.adjuntos.length > MAX_ADJUNTOS_DOCUMENTO) {
    return `Se pueden adjuntar hasta ${MAX_ADJUNTOS_DOCUMENTO} archivos.`;
  }
  return null;
}

export function validarAdjuntoDocumento(archivo: File): string | null {
  if (!archivo.type.startsWith('image/') && archivo.type !== 'application/pdf') {
    return 'Los adjuntos deben ser imágenes o documentos PDF.';
  }
  if (archivo.size > 10 * 1024 * 1024) return 'Cada archivo puede pesar hasta 10 MB.';
  return null;
}

export const DISCLAIMER_ACEPTACION =
  'El registro de aceptación o conformidad no constituye firma digital certificada.';
