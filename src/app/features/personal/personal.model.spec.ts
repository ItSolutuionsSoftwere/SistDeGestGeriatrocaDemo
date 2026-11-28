import { describe, expect, it } from 'vitest';
import {
  DatosLicencia,
  DatosPersonal,
  DatosTurno,
  validarLicencia,
  validarPersonal,
  validarTurno,
} from './personal.model';

const agente: DatosPersonal = {
  nombre: 'María',
  apellido: 'Gómez',
  dni: '30111222',
  email: 'maria@residencia.com',
  telefono: '',
  rolInterno: 'Enfermería',
  estado: 'Activo',
  fechaIngreso: '2026-02-01',
  notas: '',
};

const turno: DatosTurno = {
  fecha: '2026-11-28',
  tipo: 'Mañana',
  horaInicio: '08:00',
  horaFin: '16:00',
  notas: '',
};

const licencia: DatosLicencia = {
  tipo: 'Vacaciones',
  fechaDesde: '2026-12-10',
  fechaHasta: '2026-12-20',
  motivo: 'Vacaciones anuales',
  estado: 'Solicitada',
};

describe('validación de personal', () => {
  it('acepta un agente completo', () => {
    expect(validarPersonal(agente)).toBeNull();
  });

  it('exige nombre, apellido, rol y fecha de ingreso', () => {
    expect(validarPersonal({ ...agente, nombre: '' })).toContain('nombre');
    expect(validarPersonal({ ...agente, apellido: '' })).toContain('apellido');
    expect(validarPersonal({ ...agente, rolInterno: '' as DatosPersonal['rolInterno'] })).toContain('rol');
    expect(validarPersonal({ ...agente, fechaIngreso: '' })).toContain('ingreso');
  });

  it('rechaza email inválido', () => {
    expect(validarPersonal({ ...agente, email: 'no-valido' })).toContain('email');
  });
});

describe('validación de turnos', () => {
  it('acepta turno válido y exige fin posterior al inicio', () => {
    expect(validarTurno(turno)).toBeNull();
    expect(validarTurno({ ...turno, horaFin: '07:00' })).toContain('fin');
  });
});

describe('validación de licencias', () => {
  it('acepta licencia válida', () => {
    expect(validarLicencia(licencia)).toBeNull();
  });

  it('rechaza rango inverso y motivo vacío', () => {
    expect(validarLicencia({ ...licencia, fechaHasta: '2026-12-01' })).toContain('anterior');
    expect(validarLicencia({ ...licencia, motivo: '' })).toContain('motivo');
  });
});
