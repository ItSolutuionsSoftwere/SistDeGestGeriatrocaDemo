import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { BrandingService, NOMBRE_SISTEMA_DEFECTO } from './branding.service';

describe('BrandingService', () => {
  it('aplica los datos de la residencia sin borrar la identidad por valores vacíos', () => {
    const service = TestBed.inject(BrandingService);
    const logoOriginal = service.urlLogo;

    service.aplicar({ nombre: 'Residencia Demo', logoUrl: '   ', telefono: '0000-0000' });

    expect(service.datos().nombre).toBe('Residencia Demo');
    expect(service.datos().telefono).toBe('0000-0000');
    expect(service.urlLogo).toBe(logoOriginal);
  });

  it('mantiene un nombre de sistema configurable con valor por defecto', () => {
    const service = TestBed.inject(BrandingService);

    expect(service.datos().nombreSistema).toBe(NOMBRE_SISTEMA_DEFECTO);

    service.aplicar({ nombreSistema: 'Gestión Residencial DEMO' });
    expect(service.datos().nombreSistema).toBe('Gestión Residencial DEMO');
  });
});
