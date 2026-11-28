import { describe, expect, it } from 'vitest';
import { DatosCargo, DatosPago, validarCargo, validarPago } from './movimiento.model';

const cargo: DatosCargo = {
  residenteId: 'residente-1',
  concepto: 'Mensualidad',
  monto: 150000,
  fecha: '2026-11-28',
  observaciones: '',
};

const pago: DatosPago = {
  residenteId: 'residente-1',
  cargoId: 'cargo-1',
  monto: 150000,
  fecha: '2026-11-28',
  metodoPago: 'Transferencia',
  comprobante: '',
  observaciones: '',
};

describe('validación de cargos', () => {
  it('acepta un cargo válido', () => {
    expect(validarCargo(cargo)).toBeNull();
  });

  it('exige residente, concepto, monto positivo y fecha', () => {
    expect(validarCargo({ ...cargo, residenteId: '' })).toContain('residente');
    expect(validarCargo({ ...cargo, concepto: '' })).toContain('concepto');
    expect(validarCargo({ ...cargo, monto: 0 })).toContain('monto');
    expect(validarCargo({ ...cargo, fecha: '' })).toContain('fecha');
  });
});

describe('validación de pagos', () => {
  it('acepta un pago válido', () => {
    expect(validarPago(pago)).toBeNull();
  });

  it('exige cargo pendiente, monto y método', () => {
    expect(validarPago({ ...pago, cargoId: '' })).toContain('cargo');
    expect(validarPago({ ...pago, monto: -1 })).toContain('monto');
    expect(validarPago({ ...pago, metodoPago: '' })).toContain('método');
  });
});
