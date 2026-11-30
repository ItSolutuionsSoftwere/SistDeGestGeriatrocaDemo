import { describe, expect, it } from 'vitest';
import { FECHA_VERSION_SISTEMA, VERSION_SISTEMA } from '../../core/version';
import { CONTACTO_SOPORTE, NOVEDADES, SECCIONES_MANUAL } from './ayuda.model';

describe('contenido de ayuda', () => {
  it('incluye el instructivo completo y el contacto de soporte', () => {
    expect(SECCIONES_MANUAL.length).toBeGreaterThanOrEqual(10);
    expect(SECCIONES_MANUAL.some((s) => s.titulo === 'Medicamentos')).toBe(true);
    expect(SECCIONES_MANUAL.some((s) => s.titulo === 'Registro de horas de desarrollo – IT Solutions')).toBe(true);
    expect(CONTACTO_SOPORTE.nombre).toBe('IT Solutions - Desarrollo de software');
    expect(CONTACTO_SOPORTE.descripcion).toBe('WhatsApp · logo');
    expect(CONTACTO_SOPORTE.telefono).toBe('3517889788');
    expect(CONTACTO_SOPORTE.whatsapp).toBe('5493517889788');
  });

  it('mantiene el historial de novedades ordenado de la versión más reciente a la más antigua', () => {
    expect(NOVEDADES.length).toBeGreaterThan(0);
    expect(NOVEDADES[0].version).toBe(VERSION_SISTEMA);
    expect(VERSION_SISTEMA).toBe('1.12.0');
    expect(NOVEDADES.at(-1)?.version).toBe('1.0.0');
    expect(NOVEDADES.every((n) => n.cambios.length > 0)).toBe(true);
  });
});
