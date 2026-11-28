import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import {
  DatosPersonal,
  ESTADOS_PERSONAL,
  EstadoPersonal,
  Personal,
  ROLES_INTERNOS,
  validarPersonal,
} from './personal.model';
import { PersonalService } from './personal.service';

@Component({
  selector: 'app-personal',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, SearchField, StateView],
  templateUrl: './personal.html',
  styleUrl: './personal.css',
})
export class PersonalListado implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(PersonalService);
  private readonly auth = inject(AuthService);

  readonly rolesInternos = ROLES_INTERNOS;
  readonly estados = ESTADOS_PERSONAL;
  readonly items = signal<Personal[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly filtro = signal('');
  readonly estadoFiltro = signal<EstadoPersonal | ''>('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Personal | null>(null);
  readonly puedeEditar = computed(() => this.auth.tienePermiso('personal.editar'));

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    const estado = this.estadoFiltro();
    return this.items().filter((p) => {
      const coincide = !texto ||
        `${p.apellido} ${p.nombre} ${p.dni} ${p.rolInterno}`.toLowerCase().includes(texto);
      return coincide && (!estado || p.estado === estado);
    });
  });

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      dni: [''],
      email: [''],
      telefono: [''],
      rolInterno: ['Cuidado', Validators.required],
      estado: ['Activo', Validators.required],
      fechaIngreso: ['', Validators.required],
      notas: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.items.set(await this.service.listar());
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ rolInterno: 'Cuidado', estado: 'Activo' });
    this.formularioAbierto.set(true);
  }

  abrirEditar(item: Personal): void {
    this.editando.set(item);
    this.form.patchValue(item);
    this.formularioAbierto.set(true);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosPersonal = this.form.value;
    const errorValidacion = validarPersonal(datos);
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
