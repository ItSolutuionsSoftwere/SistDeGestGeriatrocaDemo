import { Component, input } from '@angular/core';

/** Estados uniformes de carga, error y lista vacía para todos los módulos. */
@Component({
  selector: 'app-state-view',
  standalone: true,
  template: `
    @if (cargando()) {
      <p class="estado">Cargando…</p>
    } @else if (error()) {
      <p class="estado error">{{ error() }}</p>
    } @else if (vacio()) {
      <p class="estado">No hay registros para mostrar.</p>
    }
  `,
  styles: `
    .estado { padding: 24px; text-align: center; color: #64748b; font-size: 14px; margin: 0; }
    .error { color: #b91c1c; }
  `,
})
export class StateView {
  readonly cargando = input(false);
  readonly error = input('');
  readonly vacio = input(false);
}
