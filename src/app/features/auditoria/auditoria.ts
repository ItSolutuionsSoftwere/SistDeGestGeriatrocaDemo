import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { StateView } from '../../shared/components/state-view/state-view';
import { SearchField } from '../../shared/components/search-field/search-field';
import { AuditoriaService } from './auditoria.service';
import { AuditoriaEvento, fechaMs, fechaTexto } from './auditoria.model';

@Component({
  selector: 'app-auditoria',
  standalone: true,
  imports: [ReactiveFormsModule, StateView, SearchField],
  templateUrl: './auditoria.html',
  styleUrl: './auditoria.css',
})
export class Auditoria implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AuditoriaService);

  readonly eventos = signal<AuditoriaEvento[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly texto = signal('');
  form!: FormGroup;

  readonly entidades = computed(() => [...new Set(this.eventos().map((e) => e.entidad))].sort());
  readonly acciones = computed(() => [...new Set(this.eventos().map((e) => e.accion))].sort());
  readonly usuarios = computed(() => [...new Set(this.eventos().map((e) => e.usuario))].sort());

  readonly filtrados = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    const f = this.form ? this.form.value : {};
    const desde = f['desde'] ? Date.parse(`${f['desde']}T00:00:00`) : 0;
    const hasta = f['hasta'] ? Date.parse(`${f['hasta']}T23:59:59`) : Infinity;
    return this.eventos().filter((e) => {
      const haystack = `${e.usuario} ${e.usuarioNombre} ${e.usuarioEmail} ${e.accion} ${e.entidad} ${e.referencia}`.toLowerCase();
      return (!texto || haystack.includes(texto)) &&
        (!f['accion'] || e.accion === f['accion']) &&
        (!f['entidad'] || e.entidad === f['entidad']) &&
        (!f['usuario'] || e.usuario === f['usuario']) &&
        fechaMs(e) >= desde && fechaMs(e) <= hasta;
    });
  });

  ngOnInit(): void {
    this.form = this.fb.group({ accion: [''], entidad: [''], usuario: [''], desde: [''], hasta: [''] });
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.eventos.set(await this.service.listar());
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  fechaTexto(e: AuditoriaEvento): string { return fechaTexto(e); }

  limpiarFiltros(): void { this.form.reset(); this.texto.set(''); }

  resumen(valor: unknown): string {
    if (valor === undefined) return '—';
    try {
      const s = JSON.stringify(valor);
      return s.length > 240 ? s.slice(0, 237) + '…' : s;
    } catch { return String(valor); }
  }
}
