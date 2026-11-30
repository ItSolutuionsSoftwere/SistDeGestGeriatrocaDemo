export type ModalidadLicencia = 'demo' | 'final';

export interface Licencia {
  residenciaId: string;
  modalidad: ModalidadLicencia;
  demoDesde: number | null;
  demoHasta: number | null;
  activadaEn: number | null;
  activadaPor: string;
  credencialUsuario: string;
}

export const LICENCIA_DEMO: Licencia = {
  residenciaId: '',
  modalidad: 'demo',
  demoDesde: null,
  demoHasta: null,
  activadaEn: null,
  activadaPor: '',
  credencialUsuario: '',
};

export const LICENCIA_FINAL: Licencia = {
  residenciaId: '',
  modalidad: 'final',
  demoDesde: null,
  demoHasta: null,
  activadaEn: null,
  activadaPor: '',
  credencialUsuario: '',
};

/** Acepta Timestamp de Firestore, ISO string o epoch al convertir fechas de licencia. */
export function aMillis(valor: unknown): number | null {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor === 'string') {
    const fecha = Date.parse(valor);
    return Number.isFinite(fecha) ? fecha : null;
  }
  const convertidor = (valor as { toMillis?: () => number }).toMillis;
  if (typeof convertidor === 'function') return convertidor.call(valor);
  return null;
}

export function diasRestantes(licencia: Licencia, ahora = Date.now()): number | null {
  if (licencia.modalidad === 'final' || licencia.demoHasta === null) return null;
  return Math.max(0, Math.ceil((licencia.demoHasta - ahora) / 86400000));
}

export function demoVencida(licencia: Licencia, ahora = Date.now()): boolean {
  return licencia.modalidad === 'demo'
    && licencia.demoHasta !== null
    && ahora >= licencia.demoHasta;
}
