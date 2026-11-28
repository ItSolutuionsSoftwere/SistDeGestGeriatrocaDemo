import { describe, expect, it } from 'vitest';
import { DatosCama, DatosHabitacion, validarCama, validarHabitacion } from './habitacion.model';

const habitacionBase: DatosHabitacion = {
  numero: '101',
  capacidad: 2,
  estado: 'Disponible',
  notas: '',
};

const camaBase: DatosCama = {
  numero: '1',
  estado: 'Libre',
  residenteId: '',
  fechaAsignacion: '',
};

describe('validación de habitaciones', () => {
  it('acepta una habitación válida', () => {
    expect(validarHabitacion(habitacionBase)).toBeNull();
  });

  it('exige número y capacidad entera mayor a cero', () => {
    expect(validarHabitacion({ ...habitacionBase, numero: '' })).toContain('número');
    expect(validarHabitacion({ ...habitacionBase, capacidad: 0 })).toContain('capacidad');
    expect(validarHabitacion({ ...habitacionBase, capacidad: 1.5 })).toContain('capacidad');
  });
});

describe('validación de camas', () => {
  it('acepta cama con número y exige número', () => {
    expect(validarCama(camaBase)).toBeNull();
    expect(validarCama({ ...camaBase, numero: '' })).toContain('número');
  });
});
