import { AbstractControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { esLogoUrlValida, validarLogoUrl } from './logo-url';

describe('URL del logo', () => {
  it('acepta vacío para quitar la imagen', () => {
    expect(esLogoUrlValida('')).toBe(true);
    expect(esLogoUrlValida('   ')).toBe(true);
  });

  it('acepta URLs https y http solo en desarrollo local', () => {
    expect(esLogoUrlValida('https://cdn.ejemplo.com/logo.png')).toBe(true);
    expect(esLogoUrlValida('https://localhost:4200/logo.png')).toBe(true);
    expect(esLogoUrlValida('http://localhost:4200/logo.png')).toBe(true);
    expect(esLogoUrlValida('  https://ejemplo.com/logo.svg  ')).toBe(true);
    expect(esLogoUrlValida('http://192.168.0.10/logo.png')).toBe(false);
  });

  it('rechaza esquemas peligrosos o no persistibles', () => {
    expect(esLogoUrlValida('javascript:alert(1)')).toBe(false);
    expect(esLogoUrlValida('data:image/png;base64,AAAA')).toBe(false);
    expect(esLogoUrlValida('blob:https://ejemplo.com/123')).toBe(false);
  });

  it('rechaza rutas relativas y URLs incompletas', () => {
    expect(esLogoUrlValida('/branding/logo.svg')).toBe(false);
    expect(esLogoUrlValida('//evil.com/logo.png')).toBe(false);
    expect(esLogoUrlValida('https://')).toBe(false);
    expect(esLogoUrlValida('ejemplo.com/logo.png')).toBe(false);
  });

  it('rechaza credenciales embebidas y textos demasiado largos', () => {
    expect(esLogoUrlValida('https://user:pass@ejemplo.com/logo.png')).toBe(false);
    expect(esLogoUrlValida(`https://ejemplo.com/${'a'.repeat(2100)}.png`)).toBe(false);
  });

  it('expone el error de validación para Angular', () => {
    expect(validarLogoUrl({ value: 'https://ejemplo.com/logo.png' } as AbstractControl)).toBeNull();
    expect(validarLogoUrl({ value: 'javascript:alert(1)' } as AbstractControl)).toEqual({ logoUrl: true });
    expect(validarLogoUrl({ value: null } as AbstractControl)).toBeNull();
  });
});
