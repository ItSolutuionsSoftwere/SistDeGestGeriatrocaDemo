import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  it('aplica y recuerda el tema elegido', () => {
    localStorage.removeItem('gestion-geriatrica:tema');
    const service = TestBed.inject(ThemeService);

    service.establecer('oscuro');
    TestBed.flushEffects();

    expect(service.tema()).toBe('oscuro');
    expect(document.documentElement.getAttribute('data-tema')).toBe('oscuro');
    expect(localStorage.getItem('gestion-geriatrica:tema')).toBe('oscuro');

    service.alternar();
    TestBed.flushEffects();
    expect(document.documentElement.getAttribute('data-tema')).toBe('claro');

    localStorage.removeItem('gestion-geriatrica:tema');
    document.documentElement.removeAttribute('data-tema');
  });
});
