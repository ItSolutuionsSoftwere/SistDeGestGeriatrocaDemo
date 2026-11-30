export type PermisoFamiliar =
  | 'info_institucional'
  | 'visitas.solicitar'
  | 'visitas.consultar'
  | 'comunicaciones'
  | 'notificaciones'
  | 'documentos.autorizados'
  | 'tramites.administrativos'
  | 'clinica.autorizada'
  | 'datos.privados.autorizados';

export const PERMISOS_FAMILIAR: { value: PermisoFamiliar; label: string }[] = [
  { value: 'info_institucional', label: 'Información institucional autorizada' },
  { value: 'visitas.solicitar', label: 'Solicitar visitas' },
  { value: 'visitas.consultar', label: 'Consultar visitas' },
  { value: 'comunicaciones', label: 'Comunicaciones con la residencia' },
  { value: 'notificaciones', label: 'Notificaciones institucionales' },
  { value: 'documentos.autorizados', label: 'Documentación autorizada' },
  { value: 'tramites.administrativos', label: 'Solicitudes y consultas administrativas' },
  { value: 'clinica.autorizada', label: 'Información clínica autorizada explícitamente' },
  { value: 'datos.privados.autorizados', label: 'Datos privados autorizados explícitamente' },
];

export type EstadoAutorizacion = 'Pendiente' | 'Activa' | 'Revocada';

export interface AutorizacionFamiliar {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  familiarUid: string;
  familiarNombre: string;
  familiarEmail: string;
  contactoId: string;
  estado: EstadoAutorizacion;
  permisos: PermisoFamiliar[];
  creadoPorUid: string;
  creadoPorNombre: string;
  createdAt: string;
  updatedAt: string;
  revocadoPorUid: string;
  revocadoPorNombre: string;
  revocadoEn: string;
  motivoRevocacion: string;
}

export interface ResidenteFamiliar {
  id: string;
  residenciaId: string;
  residenteId: string;
  autorizacionId: string;
  familiarUid: string;
  nombre: string;
  apellido: string;
  nombreCompleto: string;
  estado: string;
  infoAutorizada: string;
  actualizadoEn: string;
}

export type EstadoVisita = 'Solicitada' | 'Aprobada' | 'Rechazada' | 'Cancelada' | 'Completada';
export interface SolicitudVisita {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  familiarUid: string;
  familiarNombre: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo: string;
  estado: EstadoVisita;
  respuesta: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComunicacionFamiliar {
  id: string;
  residenciaId: string;
  residenteId: string;
  familiarUid: string;
  familiarNombre: string;
  origen: 'residencia' | 'familiar';
  asunto: string;
  mensaje: string;
  createdAt: string;
  createdByUid: string;
  leidaPorFamiliar: boolean;
  leidaPorResidencia: boolean;
}

export interface NotificacionFamiliar {
  id: string;
  residenciaId: string;
  residenteId: string;
  familiarUid: string;
  titulo: string;
  mensaje: string;
  tipo: string;
  createdAt: string;
  leida: boolean;
  leidaEn: string;
}

export type EstadoTramite = 'Abierta' | 'En curso' | 'Respondida' | 'Cerrada';
export interface SolicitudAdministrativa {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  familiarUid: string;
  familiarNombre: string;
  tipo: string;
  asunto: string;
  mensaje: string;
  estado: EstadoTramite;
  respuesta: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentoAutorizadoFamiliar {
  id: string;
  residenciaId: string;
  residenteId: string;
  familiarUid: string;
  titulo: string;
  tipoDocumento: string;
  clasificacion: string;
  contenidoAutorizado: string;
  autorizadoPorUid: string;
  autorizadoPorNombre: string;
  actualizadoEn: string;
}

export function idAutorizacionFamiliar(
  residenciaId: string,
  residenteId: string,
  familiarUid: string,
): string {
  return `${residenciaId}_${residenteId}_${familiarUid}`;
}

export const AVISO_NO_FIRMA_CERTIFICADA =
  'Registro de aceptación o conformidad; no constituye firma digital certificada.';
