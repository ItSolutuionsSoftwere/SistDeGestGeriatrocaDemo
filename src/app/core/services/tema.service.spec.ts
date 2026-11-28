import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TemaService } from './tema.service';

describe('TemaService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-tema');
  });

  it('alterna entre clásico y cálido aplicando el atributo global', () => {
    const service = TestBed.inject(TemaService);

    expect(service.tema()).toBe('clasico');
    expect(document.documentElement.getAttribute('data-tema')).toBe('clasico');

    service.alternar();
    expect(service.tema()).toBe('calido');
    expect(service.esCalido()).toBe(true);
    expect(document.documentElement.getAttribute('data-tema')).toBe('calido');
    expect(localStorage.getItem('gestion-geriatrica-tema')).toBe('calido');

    service.alternar();
    expect(service.tema()).toBe('clasico');
    expect(localStorage.getItem('gestion-geriatrica-tema')).toBe('clasico');
  });
});
