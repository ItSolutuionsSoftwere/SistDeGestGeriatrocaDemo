import { describe, expect, it } from 'vitest';
import { sesionDesdeClaims } from './validar-claims';

const base = {
  uid: 'uid-1',
  email: 'usuario@prueba.test',
  nombre: 'Usuario de prueba',
  claims: {
    activo: true,
    residenciaId: 'residencia-a',
    rol: 'Cuidador',
  },
};

describe('sesión construida desde custom claims', () => {
  it('acepta claims válidos e infiere permisos del rol', () => {
    const sesion = sesionDesdeClaims(base);

    expect(sesion.residenciaId).toBe('residencia-a');
    expect(sesion.rol).toBe('Cuidador');
    expect(sesion.permisos).toContain('medicamentos.administrar');
    expect(sesion.permisos).not.toContain('medicamentos.editar');
    expect(sesion.itSolutions).toBe(false);
    expect(sesion.desarrollador).toBe(false);
  });

  it('reconoce el claim interno itSolutions solo cuando es true', () => {
    const sesion = sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, itSolutions: true, desarrollador: true },
    });

    expect(sesion.itSolutions).toBe(true);
    expect(sesion.desarrollador).toBe(true);
    expect(sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, itSolutions: 'true' },
    }).itSolutions).toBe(false);
  });

  it('respeta permisos explícitos y descarta valores desconocidos', () => {
    const sesion = sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, permisos: ['cuidados.ver', 'permiso-inexistente'] },
    });

    expect(sesion.permisos).toEqual(['cuidados.ver']);
  });

  it('infiere permisos del rol con lista explícita vacía', () => {
    const sesion = sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, rol: 'Cuidador', permisos: [] },
    });

    expect(sesion.permisos).toContain('cuidados.editar');
    expect(sesion.permisos).not.toContain('administracion.ver');
  });

  it('infiero permisos del rol para personal IT con lista explícita vacía', () => {
    const sesion = sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, rol: 'Administrador', itSolutions: true, permisos: [] },
    });

    expect(sesion.itSolutions).toBe(true);
    expect(sesion.desarrollador).toBe(false);
    expect(sesion.permisos).toContain('configuracion.ver');
  });

  it('rechaza usuario inactivo', () => {
    expect(() => sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, activo: false },
    })).toThrow(/residencia\/rol/);
  });

  it('rechaza falta de residencia o rol inválido', () => {
    expect(() => sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, residenciaId: '' },
    })).toThrow(/residencia\/rol/);

    expect(() => sesionDesdeClaims({
      ...base,
      claims: { ...base.claims, rol: 'SuperUsuario' },
    })).toThrow(/residencia\/rol/);
  });
});
