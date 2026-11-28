import { describe, expect, it } from 'vitest';
import { confirmarResidencia } from './propiedad';

describe('confirmarResidencia', () => {
  it('acepta documentos de la residencia de la sesión', () => {
    expect(() => confirmarResidencia({ residenciaId: 'residencia-a' }, 'residencia-a', 'la cama')).not.toThrow();
  });

  it('rechaza documentos de otra residencia', () => {
    expect(() => confirmarResidencia({ residenciaId: 'residencia-b' }, 'residencia-a', 'la cama'))
      .toThrow('La cama no pertenece a tu residencia.');
  });

  it('rechaza documentos inexistentes o sin residenciaId', () => {
    expect(() => confirmarResidencia(undefined, 'residencia-a', 'el residente'))
      .toThrow('El residente no pertenece a tu residencia.');
    expect(() => confirmarResidencia({ nombre: 'sin residencia' }, 'residencia-a', 'el contacto'))
      .toThrow('El contacto no pertenece a tu residencia.');
  });
});
