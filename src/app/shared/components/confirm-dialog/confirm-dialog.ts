import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (abierto()) {
      <div class="fondo" (click)="cancelar.emit()" (keydown.escape)="cancelar.emit()">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-dialog" (click)="$event.stopPropagation()">
          <h2 id="titulo-dialog">{{ titulo() }}</h2>
          <p>{{ mensaje() }}</p>
          <div class="acciones">
            <button type="button" (click)="cancelar.emit()">Cancelar</button>
            <button type="button" class="peligro" (click)="confirmar.emit()">{{ textoConfirmar() }}</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .fondo { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: flex; align-items: center; justify-content: center; z-index: 100; }
    .modal { background: var(--superficie); border-radius: 12px; padding: 24px; width: min(420px, 90vw); box-shadow: 0 20px 40px rgba(0,0,0,.2); }
    h2 { margin: 0 0 8px; font-size: 18px; color: var(--primario-oscuro); }
    p { margin: 0 0 20px; font-size: 14px; color: var(--texto-suave); }
    .acciones { display: flex; gap: 8px; justify-content: flex-end; }
    button { padding: 10px 18px; border: 1px solid var(--borde-control); border-radius: 9px; background: var(--superficie); color: var(--texto); cursor: pointer; font: inherit; font-size: 13px; font-weight: 600; transition: background .15s ease, border-color .15s ease; }
    button:hover { background: var(--primario-claro); border-color: var(--primario); }
    .peligro { background: var(--accion-relleno); border-color: var(--accion-borde); color: #fff; box-shadow: var(--accion-sombra); }
    .peligro:hover { background: var(--primario-oscuro); border-color: var(--primario-oscuro); }
  `,
})
export class ConfirmDialog {
  readonly abierto = input(false);
  readonly titulo = input('Confirmar acción');
  readonly mensaje = input('');
  readonly textoConfirmar = input('Confirmar');

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();
}
