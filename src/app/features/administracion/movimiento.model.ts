export type TipoMovimiento = 'Cargo' | 'Pago';
export type EstadoCargo = 'Pendiente' | 'Pagado' | 'Anulado';
export type MetodoPago = 'Efectivo' | 'Transferencia' | 'MercadoPago' | 'Otro';

export const METODOS_PAGO: MetodoPago[] = ['Efectivo', 'Transferencia', 'MercadoPago', 'Otro'];

export interface MovimientoEconomico {
  id: string;
  residenciaId: string;
  residenteId: string;
  residenteNombre: string;
  tipo: TipoMovimiento;
  concepto: string;
  monto: number;
  fecha: string;
  estado: EstadoCargo | 'Aplicado';
  metodoPago: MetodoPago | '';
  comprobante: string;
  cargoId: string;
  numeroRecibo: string;
  observaciones: string;
  creadoPorUid: string;
  creadoPorNombre: string;
  createdAt: string;
}

export type DatosCargo = Pick<
  MovimientoEconomico,
  'residenteId' | 'concepto' | 'monto' | 'fecha' | 'observaciones'
>;

export type DatosPago = Pick<
  MovimientoEconomico,
  'residenteId' | 'cargoId' | 'monto' | 'fecha' | 'metodoPago' | 'comprobante' | 'observaciones'
>;

export function validarCargo(datos: DatosCargo): string | null {
  if (!datos.residenteId) return 'Seleccioná un residente.';
  if (!datos.concepto?.trim()) return 'El concepto es requerido.';
  if (!Number.isFinite(Number(datos.monto)) || Number(datos.monto) <= 0) {
    return 'El monto debe ser mayor a cero.';
  }
  if (!datos.fecha) return 'La fecha es requerida.';
  return null;
}

export function validarPago(datos: DatosPago): string | null {
  if (!datos.residenteId) return 'Seleccioná un residente.';
  if (!datos.cargoId) return 'Seleccioná un cargo pendiente.';
  if (!Number.isFinite(Number(datos.monto)) || Number(datos.monto) <= 0) {
    return 'El monto debe ser mayor a cero.';
  }
  if (!datos.fecha) return 'La fecha es requerida.';
  if (!datos.metodoPago) return 'El método de pago es requerido.';
  return null;
}
