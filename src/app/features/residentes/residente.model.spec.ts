import { describe, expect, it } from 'vitest';
import { DatosContacto, DatosResidente, validarContacto, validarResidente } from './residente.model';

const residenteBase: DatosResidente = {
  nombre: 'Ana',
  apellido: 'Pérez',
  dni: '12345678',
  fechaNacimiento: '1940-05-10',
  estado: 'Activo',
  fechaIngreso: '2026-01-15',
  fechaEgreso: '',
  habitacionId: '',
  observaciones: '',
};

const contactoBase: DatosContacto = {
  nombre: 'Luis Pérez',
  vinculo: 'Hijo',
  telefono: '3511234567',
  email: '',
};

describe('validación de residentes', () => {
  it('acepta un residente completo', () => {
    expect(validarResidente(residenteBase)).toBeNull();
  });

  it('rechaza faltar nombre o fecha de ingreso', () => {
    expect(validarResidente({ ...residenteBase, nombre: '' })).toContain('nombre');
    expect(validarResidente({ ...residenteBase, fechaIngreso: '' })).toContain('ingreso');
  });

  it('rechaza egreso anterior al ingreso', () => {
    expect(validarResidente({ ...residenteBase, fechaEgreso: '2025-01-01' })).toContain('egreso');
  });
});

describe('validación de contactos', () => {
  it('acepta contacto con teléfono', () => {
    expect(validarContacto(contactoBase)).toBeNull();
  });

  it('exige algún medio de contacto y valida el email', () => {
    expect(validarContacto({ ...contactoBase, telefono: '', email: '' })).toContain('contacto');
    expect(validarContacto({ ...contactoBase, email: 'invalido' })).toContain('email');
  });
});
