import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import {
  DatosHabitacion,
  ESTADOS_HABITACION,
  EstadoHabitacion,
  Habitacion,
  validarHabitacion,
} from './habitacion.model';
import { HabitacionesService } from './habitaciones.service';

@Component({
  selector: 'app-habitaciones',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SearchField, StateView],
  templateUrl: './habitaciones.html',
  styleUrl: './habitaciones.css',
})
export class Habitaciones implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(HabitacionesService);
  private readonly auth = inject(AuthService);

  readonly estados = ESTADOS_HABITACION;
  readonly habitaciones = signal<Habitacion[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly filtro = signal('');
  readonly estadoFiltro = signal<EstadoHabitacion | ''>('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Habitacion | null>(null);
  readonly puedeEditar = computed(() => this.auth.tienePermiso('habitaciones.editar'));

  readonly filtradas = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const estado = this.estadoFiltro();
    return this.habitaciones().filter((h) =>
      (!texto || h.numero.toLowerCase().includes(texto)) && (!estado || h.estado === estado));
  });

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      numero: ['', Validators.required],
      capacidad: [1, [Validators.required, Validators.min(1)]],
      estado: ['Disponible', Validators.required],
      notas: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.habitaciones.set(await this.service.listar());
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ capacidad: 1, estado: 'Disponible' });
    this.formularioAbierto.set(true);
  }

  abrirEditar(habitacion: Habitacion): void {
    this.editando.set(habitacion);
    this.form.patchValue(habitacion);
    this.formularioAbierto.set(true);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosHabitacion = this.form.value;
    const errorValidacion = validarHabitacion(datos);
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
}
