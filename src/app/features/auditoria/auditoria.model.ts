export interface RegistroAfectado {
  entidad: string;
  id: string;
  residenciaId?: string;
}

export interface AuditoriaEvento {
  id: string;
  residenciaId: string;
  usuario: string;
  usuarioNombre: string;
  usuarioEmail: string;
  accion: string;
  entidad: string;
  referencia: string;
  registroAfectado?: RegistroAfectado;
  antes?: unknown;
  despues?: unknown;
  camposModificados?: string[];
  detalle?: string;
  origen?: string;
  fecha: unknown;
  hora: string;
}

export function fechaMs(evento: AuditoriaEvento): number {
  const f = evento.fecha as { toDate?: () => Date; seconds?: number; _seconds?: number } | string | null;
  if (!f) return 0;
  if (typeof f === 'string') return Date.parse(f) || 0;
  if (typeof f.toDate === 'function') return f.toDate().getTime();
  const seg = (f.seconds ?? f._seconds ?? 0) as number;
  return seg * 1000;
}

export function fechaTexto(evento: AuditoriaEvento): string {
  const ms = fechaMs(evento);
  return ms ? new Date(ms).toLocaleString('es-AR') : (evento.hora || '—');
}
