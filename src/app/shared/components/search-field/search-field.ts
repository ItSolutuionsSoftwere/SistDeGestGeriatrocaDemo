import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-search-field',
  standalone: true,
  template: `
    <div class="buscador">
      <span class="material-symbols-outlined">search</span>
      <input
        type="search"
        [placeholder]="placeholder()"
        [value]="value()"
        (input)="onInput($event)"
        [attr.aria-label]="placeholder()">
    </div>
  `,
  styles: `
    .buscador { position: relative; display: flex; align-items: center; max-width: 320px; }
    .material-symbols-outlined { position: absolute; left: 10px; font-size: 20px; color: #94a3b8; }
    input { width: 100%; padding: 9px 12px 9px 36px; border: 1px solid #d7dde3; border-radius: 8px; font: inherit; font-size: 14px; outline: none; }
    input:focus { border-color: #0d9488; }
  `,
})
export class SearchField {
  readonly placeholder = input('Buscar…');
  readonly value = input('');
  readonly valueChange = output<string>();

  onInput(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}
