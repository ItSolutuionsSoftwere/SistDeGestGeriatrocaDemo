import { describe, expect, it } from 'vitest';
import { permisosPorRol, tienePermiso } from './permisos';

describe('permisos por rol', () => {
  it('el administrador tiene todos los permisos declarados', () => {
    const permisos = permisosPorRol('Administrador');
    expect(permisos).toContain('usuarios.editar');
    expect(permisos).toContain('medicamentos.administrar');
    expect(permisos).toContain('configuracion.editar');
  });

  it('un cuidador no puede editar usuarios ni indicaciones médicas', () => {
    const permisos = permisosPorRol('Cuidador');
    expect(tienePermiso(permisos, 'cuidados.editar')).toBe(true);
    expect(tienePermiso(permisos, 'medicamentos.administrar')).toBe(true);
    expect(tienePermiso(permisos, 'usuarios.editar')).toBe(false);
    expect(tienePermiso(permisos, 'medicamentos.editar')).toBe(false);
  });

  it('devuelve copias, no la lista original', () => {
    const a = permisosPorRol('Profesional');
    a.pop();
    expect(permisosPorRol('Profesional').length).toBeGreaterThan(a.length);
  });
});
