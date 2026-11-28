import { describe, expect, it } from 'vitest';
import { LICENCIA_DEMO, Licencia, aMillis, demoVencida, diasRestantes } from './licencia.model';

describe('estado de licencia', () => {
  const ahora = new Date('2026-11-28T12:00:00Z').getTime();

  it('convierte fechas de Firestore, ISO y epoch', () => {
    expect(aMillis({ toMillis: () => ahora })).toBe(ahora);
    expect(aMillis('2026-11-28T12:00:00.000Z')).toBe(ahora);
    expect(aMillis(ahora)).toBe(ahora);
    expect(aMillis('fecha-invalida')).toBeNull();
  });

  it('calcula días restantes y detecta vencimiento solo en demo con fecha', () => {
    const demo: Licencia = {
      ...LICENCIA_DEMO,
      demoHasta: ahora + 2 * 86400000,
    };
    expect(diasRestantes(demo, ahora)).toBe(2);
    expect(demoVencida(demo, ahora)).toBe(false);
    expect(demoVencida(demo, ahora + 3 * 86400000)).toBe(true);
    expect(diasRestantes({ ...demo, modalidad: 'final' }, ahora)).toBeNull();
    expect(demoVencida({ ...LICENCIA_DEMO }, ahora)).toBe(false);
  });
});
