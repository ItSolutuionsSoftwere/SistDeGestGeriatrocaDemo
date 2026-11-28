import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import {
  DatosResidente,
  ESTADOS_RESIDENTE,
  EstadoResidente,
  Residente,
  validarResidente,
} from './residente.model';
import { ResidentesService } from './residentes.service';

@Component({
  selector: 'app-residentes',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog, SearchField, StateView],
  templateUrl: './residentes.html',
  styleUrl: './residentes.css',
})
export class Residentes implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly estados = ESTADOS_RESIDENTE;
  readonly residentes = signal<Residente[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly filtro = signal('');
  readonly estadoFiltro = signal<EstadoResidente | ''>('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Residente | null>(null);
  readonly confirmando = signal<Residente | null>(null);
  readonly puedeEditar = computed(() => this.auth.tienePermiso('residentes.editar'));

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const estado = this.estadoFiltro();
    return this.residentes().filter((r) => {
      const coincideTexto = !texto ||
        `${r.apellido} ${r.nombre} ${r.dni}`.toLowerCase().includes(texto);
      return coincideTexto && (!estado || r.estado === estado);
    });
  });

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      dni: [''],
      fechaNacimiento: [''],
      fechaIngreso: ['', Validators.required],
      fechaEgreso: [''],
      habitacionId: [''],
      estado: ['Activo', Validators.required],
      observaciones: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.residentes.set(await this.service.listar());
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ estado: 'Activo' });
    this.formularioAbierto.set(true);
  }

  abrirEditar(residente: Residente): void {
    this.editando.set(residente);
    this.form.patchValue(residente);
    this.formularioAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosResidente = this.form.value;
    const errorValidacion = validarResidente(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.guardando.set(true);
    try {
      const editando = this.editando();
      if (editando) {
        await this.service.actualizar(editando.id, datos);
      } else {
        await this.service.crear(datos);
      }
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirEgreso(residente: Residente): void {
    this.confirmando.set(residente);
  }

  async confirmarEgreso(): Promise<void> {
    const residente = this.confirmando();
    if (!residente) return;

    this.confirmando.set(null);
    this.error.set('');
    try {
      await this.service.actualizar(residente.id, {
        estado: 'Egresado',
        fechaEgreso: new Date().toISOString().slice(0, 10),
      });
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }
}
