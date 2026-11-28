import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (abierto()) {
      <div class="fondo" (click)="cancelar.emit()">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <h2>{{ titulo() }}</h2>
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
    .modal { background: #fff; border-radius: 12px; padding: 24px; width: min(420px, 90vw); box-shadow: 0 20px 40px rgba(0,0,0,.2); }
    h2 { margin: 0 0 8px; font-size: 18px; }
    p { margin: 0 0 20px; font-size: 14px; color: #64748b; }
    .acciones { display: flex; gap: 8px; justify-content: flex-end; }
    button { padding: 9px 16px; border: 1px solid #d7dde3; border-radius: 8px; background: #fff; cursor: pointer; font: inherit; }
    .peligro { background: #b91c1c; border-color: #b91c1c; color: #fff; }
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
