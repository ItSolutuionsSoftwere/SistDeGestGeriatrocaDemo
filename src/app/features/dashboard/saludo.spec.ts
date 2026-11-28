import { describe, expect, it } from 'vitest';
import { saludoPorHora } from './saludo';

describe('saludoPorHora', () => {
  it('usa buenos días entre las 5 y las 12', () => {
    expect(saludoPorHora(5)).toBe('Buenos días');
    expect(saludoPorHora(11)).toBe('Buenos días');
  });

  it('usa buenas tardes entre las 12 y las 20', () => {
    expect(saludoPorHora(12)).toBe('Buenas tardes');
    expect(saludoPorHora(19)).toBe('Buenas tardes');
  });

  it('usa buenas noches de noche y de madrugada', () => {
    expect(saludoPorHora(20)).toBe('Buenas noches');
    expect(saludoPorHora(0)).toBe('Buenas noches');
    expect(saludoPorHora(4)).toBe('Buenas noches');
  });
});
