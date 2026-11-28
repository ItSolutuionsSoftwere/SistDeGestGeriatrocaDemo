import { Injectable, computed, signal } from '@angular/core';

export type Tema = 'clasico' | 'calido';

const CLAVE_PREFERENCIA = 'gestion-geriatrica-tema';

/**
 * Preferencia visual únicamente: la autoridad de la sesión sigue siendo
 * Firebase/claims. Nunca guarda datos clínicos ni permisos.
 */
@Injectable({ providedIn: 'root' })
export class TemaService {
  private readonly valor = signal<Tema>(this.leerPreferencia());

  readonly tema = this.valor.asReadonly();
  readonly esCalido = computed(() => this.valor() === 'calido');

  constructor() {
    this.aplicar();
  }

  iniciar(): void {
    this.aplicar();
  }

  alternar(): void {
    this.valor.update((tema) => (tema === 'calido' ? 'clasico' : 'calido'));
    this.guardarPreferencia();
    this.aplicar();
  }

  private leerPreferencia(): Tema {
    if (typeof localStorage === 'undefined') return 'clasico';
    return localStorage.getItem(CLAVE_PREFERENCIA) === 'calido' ? 'calido' : 'clasico';
  }

  private guardarPreferencia(): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CLAVE_PREFERENCIA, this.valor());
  }

  private aplicar(): void {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-tema', this.valor());
  }
}
