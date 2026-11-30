import { TIPOS_TURNO, TipoTurno } from '../personal/personal.model';

/** Los turnos son los mismos del módulo de personal; no se duplica el catálogo. */
export type TipoTurnoEntrega = TipoTurno;
export const TURNOS_ENTREGA: TipoTurnoEntrega[] = [...TIPOS_TURNO];

export interface EntregaTurno {
  id: string;
  residenciaId: string;
  fecha: string;
  turnoEntregado: TipoTurnoEntrega;
  turnoRecibido: TipoTurnoEntrega;
  resumen: string;
  tareasPendientes: string[];
  observacionesEntrega: string;
  entregadoUid: string;
  entregadoNombre: string;
  entregadoEn: string;
  recibidoUid: string;
  recibidoNombre: string;
  recibidoEn: string;
  observacionesRecepcion: string;
  confirmada: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Quien entrega fija el resumen; la fecha y el entregante los fija el servicio. */
export type DatosEntregaTurno = Pick<
  EntregaTurno,
  'turnoEntregado' | 'turnoRecibido' | 'resumen' | 'tareasPendientes' | 'observacionesEntrega'
>;

/** La recepción solo puede registrar observaciones, tareas y la confirmación. */
export type DatosRecepcionTurno = Pick<
  EntregaTurno,
  'tareasPendientes' | 'observacionesRecepcion'
>;

export function lineasATareas(texto: string): string[] {
  return texto.split('\n').map((linea) => linea.trim()).filter((linea) => linea.length > 0);
}

export function validarEntrega(datos: DatosEntregaTurno): string | null {
  if (!TURNOS_ENTREGA.includes(datos.turnoEntregado)) return 'Seleccioná el turno que entregás.';
  if (!TURNOS_ENTREGA.includes(datos.turnoRecibido)) return 'Seleccioná el turno que recibe.';
  if (!datos.resumen?.trim()) return 'El resumen para el turno entrante es requerido.';
  if (!Array.isArray(datos.tareasPendientes)) return 'Las tareas pendientes no son válidas.';
  return null;
}

export function validarRecepcion(datos: DatosRecepcionTurno): string | null {
  if (!Array.isArray(datos.tareasPendientes)) return 'Las tareas pendientes no son válidas.';
  if (!datos.observacionesRecepcion?.trim()) return 'Registrá una observación de recepción.';
  return null;
}
