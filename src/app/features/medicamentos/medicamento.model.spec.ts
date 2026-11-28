import { describe, expect, it } from 'vitest';
import {
  DatosAdministracion,
  DatosIndicacion,
  validarAdministracion,
  validarIndicacion,
} from './medicamento.model';

const indicacion: DatosIndicacion = {
  residenteId: 'residente-1',
  medicamento: 'Medicamento de prueba',
  dosis: '1 comprimido',
  via: 'Oral',
  frecuencia: 'cada 8 horas',
  horarios: ['08:00', '16:00'],
  fechaInicio: '2026-11-28',
  fechaFin: '',
  observaciones: '',
};

const administracion: DatosAdministracion = {
  residenteId: 'residente-1',
  residenteNombre: 'Pérez, Ana',
  indicacionId: 'indicacion-1',
  medicamento: 'Medicamento de prueba',
  dosis: '1 comprimido',
  horarioProgramado: '08:00',
  fechaAdministracion: '2026-11-28T08:05',
  observaciones: '',
};

describe('validación de indicaciones', () => {
  it('acepta una indicación completa sin calcular dosis', () => {
    expect(validarIndicacion(indicacion)).toBeNull();
  });

  it('exige residente, medicamento, dosis, vía, frecuencia, horarios y fecha', () => {
    expect(validarIndicacion({ ...indicacion, residenteId: '' })).toContain('residente');
    expect(validarIndicacion({ ...indicacion, medicamento: '' })).toContain('medicamento');
    expect(validarIndicacion({ ...indicacion, dosis: '' })).toContain('dosis');
    expect(validarIndicacion({ ...indicacion, horarios: [] })).toContain('horario');
    expect(validarIndicacion({ ...indicacion, fechaInicio: '' })).toContain('fecha');
  });

  it('rechaza horarios con formato inválido', () => {
    expect(validarIndicacion({ ...indicacion, horarios: ['8:00'] })).toContain('HH:mm');
  });
});

describe('validación de administraciones', () => {
  it('acepta un registro completo', () => {
    expect(validarAdministracion(administracion)).toBeNull();
  });

  it('exige indicación, horario y fecha reales', () => {
    expect(validarAdministracion({ ...administracion, indicacionId: '' })).toContain('indicación');
    expect(validarAdministracion({ ...administracion, horarioProgramado: '' })).toContain('horario');
    expect(validarAdministracion({ ...administracion, fechaAdministracion: '' })).toContain('fecha');
  });
});
