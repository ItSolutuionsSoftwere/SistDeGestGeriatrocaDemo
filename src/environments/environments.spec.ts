import { describe, expect, it } from 'vitest';
import { environment } from './environment';
import { environment as development } from './environment.development';
import { environment as localExample } from './environment.local.example';
import { environment as production } from './environment.production';
import { environment as test } from './environment.emuladores';

describe('separación de entornos', () => {
  it('marca cada entorno con su destino correcto', () => {
    expect(environment.production).toBe(false);
    expect(development.production).toBe(false);
    expect(test.production).toBe(false);
    expect(test.useEmulators).toBe(true);
    expect(production.production).toBe(true);
    expect(production.useEmulators).toBe(false);
  });

  it('conserva plantillas sin valores reales en el repositorio', () => {
    for (const config of [environment, development, test, production, localExample]) {
      for (const valor of Object.values(config.firebase)) {
        const esPlantilla = valor.startsWith('REEMPLAZAR');
        const esDemo = config === test && valor.startsWith('demo-');
        expect(esPlantilla || esDemo).toBe(true);
      }
    }
  });

  it('mantiene la misma forma de configuración en todos los entornos', () => {
    const claves = Object.keys(environment.firebase).sort();
    for (const config of [development, test, production, localExample]) {
      expect(Object.keys(config.firebase).sort()).toEqual(claves);
    }
  });
});
