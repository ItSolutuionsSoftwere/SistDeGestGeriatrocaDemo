import { describe, expect, it } from 'vitest';
import { DatosCuidado, validarCuidado } from './cuidado.model';

const registro: DatosCuidado = {
  residenteId: 'residente-1',
  tipo: 'Control diario',
  fecha: '2026-11-28',
  turno: 'Mañana',
  observaciones: 'Sin novedades.',
  evolucion: '',
};

describe('validación de cuidados', () => {
  it('acepta un registro completo', () => {
    expect(validarCuidado(registro)).toBeNull();
  });

  it('exige residente, tipo, fecha, turno y observaciones', () => {
    expect(validarCuidado({ ...registro, residenteId: '' })).toContain('residente');
    expect(validarCuidado({ ...registro, tipo: '' as DatosCuidado['tipo'] })).toContain('tipo');
    expect(validarCuidado({ ...registro, fecha: '' })).toContain('fecha');
    expect(validarCuidado({ ...registro, turno: '' as DatosCuidado['turno'] })).toContain('turno');
    expect(validarCuidado({ ...registro, observaciones: '' })).toContain('observaciones');
  });
});
