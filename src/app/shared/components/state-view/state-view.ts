import { Component, input } from '@angular/core';

/** Estados uniformes de carga, error y lista vacía para todos los módulos. */
@Component({
  selector: 'app-state-view',
  standalone: true,
  template: `
    @if (cargando()) {
      <p class="estado" aria-live="polite">Cargando…</p>
    } @else if (error()) {
      <p class="estado error" role="alert">{{ error() }}</p>
    } @else if (vacio()) {
      <p class="estado" aria-live="polite">No hay registros para mostrar.</p>
    }
  `,
  styles: `
    .estado { padding: 24px; text-align: center; color: var(--texto-suave); font-size: 14px; margin: 0; }
    .error { color: #b03a2e; }
  `,
})
export class StateView {
  readonly cargando = input(false);
  readonly error = input('');
  readonly vacio = input(false);
}
