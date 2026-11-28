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

  it('aplica los textos configurados para cada franja', () => {
    const personalizados = { manana: 'Buen día', tarde: 'Buenas tardes', noche: 'Buenas noches' };
    expect(saludoPorHora(9, personalizados)).toBe('Buen día');
    expect(saludoPorHora(15, personalizados)).toBe('Buenas tardes');
    expect(saludoPorHora(22, personalizados)).toBe('Buenas noches');
  });

  it('usa el texto por defecto cuando la franja configurada está vacía', () => {
    expect(saludoPorHora(9, { manana: '   ' })).toBe('Buenos días');
    expect(saludoPorHora(15, { tarde: '' })).toBe('Buenas tardes');
    expect(saludoPorHora(22, { noche: '' })).toBe('Buenas noches');
  });
});
