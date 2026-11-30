import { describe, expect, it } from 'vitest';
import { aCsv, escaparCsv } from './informe.model';

describe('exportación CSV', () => {
  it('escapa comillas dobles', () => {
    expect(escaparCsv('Pérez, "Ana"')).toBe('"Pérez, ""Ana"""');
  });

  it('evita inyección CSV', () => {
    expect(escaparCsv('=SUM(A1)')).toBe('"\'=SUM(A1)"');
  });

  it('genera encabezado y filas separadas por punto y coma', () => {
    const csv = aCsv(
      [{ clave: 'nombre', titulo: 'Nombre' }, { clave: 'estado', titulo: 'Estado' }],
      [{ nombre: 'Ana Pérez', estado: 'Activo' }],
    );
    expect(csv).toContain('"Nombre";"Estado"');
    expect(csv).toContain('"Ana Pérez";"Activo"');
    expect(csv.startsWith('\uFEFF')).toBe(true);
  });
});
