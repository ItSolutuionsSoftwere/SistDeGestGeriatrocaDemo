import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

export type Tema = 'claro' | 'oscuro';

const CLAVE_PREFERENCIA = 'gestion-geriatrica:tema';

/**
 * Preferencia de presentación. Se guarda en localStorage solo para recordar la elección
 * visual del usuario; nunca se usa como autoridad de autenticación ni de permisos.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly estado = signal<Tema>(this.leerPreferencia());

  readonly tema = this.estado.asReadonly();

  constructor() {
    effect(() => {
      this.document.documentElement.setAttribute('data-tema', this.estado());
    });
  }

  alternar(): void {
    this.establecer(this.estado() === 'oscuro' ? 'claro' : 'oscuro');
  }

  establecer(tema: Tema): void {
    this.estado.set(tema);
    try {
      globalThis.localStorage?.setItem(CLAVE_PREFERENCIA, tema);
    } catch {
      // Modo privado o almacenamiento bloqueado: el tema sigue aplicando en la sesión.
    }
  }

  private leerPreferencia(): Tema {
    try {
      const guardado = globalThis.localStorage?.getItem(CLAVE_PREFERENCIA);
      if (guardado === 'claro' || guardado === 'oscuro') return guardado;
    } catch {
      // Sin acceso a localStorage se respeta la preferencia del sistema.
    }
    return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro';
  }
}
