/** Modelo y cálculos puros del registro interno de horas de desarrollo de IT Solutions. */

export const ACTIVIDADES_DESARROLLO = [
  'Desarrollo',
  'Personalización',
  'Modificación',
  'Corrección de errores',
  'Mantenimiento',
  'Actualización',
  'Investigación y planificación',
] as const;

export type ActividadDesarrollo = (typeof ACTIVIDADES_DESARROLLO)[number];
export type EstadoHoraDesarrollo = 'En curso' | 'Finalizado';

export interface RegistroHoraDesarrollo {
  id: string;
  residenciaId: string;
  proyecto: string;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  modulo: string;
  actividad: ActividadDesarrollo;
  descripcion: string;
  horas: number;
  minutos: number;
  observaciones: string;
  estado: EstadoHoraDesarrollo;
  cargaHistorica: boolean;
  autorUid: string;
  autorNombre: string;
  createdAt: string;
  updatedAt?: string;
  cronometroInicioMs?: number;
  cronometroAcumuladoMs?: number;
  cronometroPausado?: boolean;
}

export type DatosHoraDesarrollo = Pick<
  RegistroHoraDesarrollo,
  'proyecto' | 'fecha' | 'horaInicio' | 'horaFin' | 'modulo' | 'actividad'
  | 'descripcion' | 'horas' | 'minutos' | 'observaciones'
>;

export interface FiltrosHoras {
  proyecto: string;
  desde: string;
  hasta: string;
  modulo: string;
  actividad: string;
}

export interface ConfiguracionDesarrollo {
  valorHora: number;
  moneda: string;
  updatedAt: string;
}

export const FILTROS_VACIOS: FiltrosHoras = {
  proyecto: '',
  desde: '',
  hasta: '',
  modulo: '',
  actividad: '',
};

/** Convierte "HH:mm" a minutos; devuelve null si el valor no es una hora válida. */
export function minutosDesdeHora(hora: string): number | null {
  const coincidencia = /^(\d{1,2}):(\d{2})$/.exec(hora.trim());
  if (!coincidencia) return null;
  const horas = Number(coincidencia[1]);
  const minutos = Number(coincidencia[2]);
  if (horas > 23 || minutos > 59) return null;
  return horas * 60 + minutos;
}

/** Calcula horas y minutos entre dos horarios del mismo día; null si el rango no es válido. */
export function duracionEntreHoras(
  horaInicio: string,
  horaFin: string
): { horas: number; minutos: number } | null {
  const inicio = minutosDesdeHora(horaInicio);
  const fin = minutosDesdeHora(horaFin);
  if (inicio === null || fin === null || fin < inicio) return null;
  const total = fin - inicio;
  return { horas: Math.floor(total / 60), minutos: total % 60 };
}

/** Solo suman los registros finalizados; un registro en curso queda pendiente. */
export function minutosRegistro(registro: RegistroHoraDesarrollo): number {
  if (registro.estado !== 'Finalizado') return 0;
  return Math.max(0, registro.horas) * 60 + Math.max(0, registro.minutos);
}

export function formatearDuracion(totalMinutos: number): string {
  const horas = Math.floor(totalMinutos / 60);
  const minutos = totalMinutos % 60;
  return `${horas} h ${String(minutos).padStart(2, '0')} min`;
}

export function formatearCronometro(milisegundos: number): string {
  const total = Math.max(0, Math.floor(milisegundos / 1000));
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor((total % 3600) / 60);
  const segundos = total % 60;
  return [horas, minutos, segundos].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Valor informativo interno: nunca genera ventas, facturas ni movimientos de caja. */
export function valorEstimado(totalMinutos: number, valorHora: number): number {
  if (totalMinutos <= 0 || valorHora <= 0) return 0;
  return Math.round((totalMinutos / 60) * valorHora);
}

export function formatearMonto(monto: number, moneda = 'ARS'): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 0,
  }).format(monto);
}

export function filtrarRegistros(
  registros: readonly RegistroHoraDesarrollo[],
  filtros: FiltrosHoras
): RegistroHoraDesarrollo[] {
  return registros.filter((registro) => {
    if (filtros.proyecto && registro.proyecto !== filtros.proyecto) return false;
    if (filtros.desde && registro.fecha < filtros.desde) return false;
    if (filtros.hasta && registro.fecha > filtros.hasta) return false;
    if (filtros.modulo && registro.modulo !== filtros.modulo) return false;
    if (filtros.actividad && registro.actividad !== filtros.actividad) return false;
    return true;
  });
}

export function totalizarPor(
  registros: readonly RegistroHoraDesarrollo[],
  campo: 'proyecto' | 'modulo' | 'actividad'
): Array<{ clave: string; minutos: number }> {
  const resultado = new Map<string, number>();
  for (const registro of registros) {
    const clave = registro[campo] || 'Sin especificar';
    resultado.set(clave, (resultado.get(clave) ?? 0) + minutosRegistro(registro));
  }
  return [...resultado.entries()]
    .map(([clave, minutos]) => ({ clave, minutos }))
    .sort((a, b) => b.minutos - a.minutos || a.clave.localeCompare(b.clave));
}

export function totalMinutos(registros: readonly RegistroHoraDesarrollo[]): number {
  return registros.reduce((suma, registro) => suma + minutosRegistro(registro), 0);
}

function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const valor = new Date(`${fecha}T00:00:00Z`);
  return Number.isFinite(valor.getTime()) && valor.toISOString().slice(0, 10) === fecha;
}

export function validarHoraDesarrollo(datos: DatosHoraDesarrollo): string | null {
  if (!datos.proyecto.trim()) return 'Ingresá el proyecto o sistema.';
  if (!esFechaValida(datos.fecha)) return 'Ingresá una fecha de trabajo válida.';
  if (!datos.modulo.trim()) return 'Ingresá el módulo trabajado.';
  if (!ACTIVIDADES_DESARROLLO.includes(datos.actividad)) return 'Elegí un tipo de actividad.';
  if (!datos.descripcion.trim()) return 'Describí el trabajo realizado.';
  if (datos.horaInicio && datos.horaFin && !duracionEntreHoras(datos.horaInicio, datos.horaFin)) {
    return 'La hora de finalización debe ser posterior a la de inicio.';
  }
  if (!Number.isFinite(datos.horas) || datos.horas < 0 || !Number.isFinite(datos.minutos)
      || datos.minutos < 0 || datos.minutos > 59) {
    return 'Revisá las horas y los minutos adicionales.';
  }
  return null;
}

export function esDuplicado(
  registros: readonly RegistroHoraDesarrollo[],
  datos: DatosHoraDesarrollo,
  idExcluido = ''
): boolean {
  return registros.some((registro) =>
    registro.id !== idExcluido
    && registro.proyecto.trim().toLowerCase() === datos.proyecto.trim().toLowerCase()
    && registro.fecha === datos.fecha
    && registro.horaInicio === datos.horaInicio
    && registro.modulo.trim().toLowerCase() === datos.modulo.trim().toLowerCase()
    && registro.descripcion.trim().toLowerCase() === datos.descripcion.trim().toLowerCase()
  );
}
