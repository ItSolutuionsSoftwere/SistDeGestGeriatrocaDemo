import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { StateView } from '../../shared/components/state-view/state-view';
import { Cama, DatosCama, ESTADOS_CAMA, EstadoCama, Habitacion, validarCama } from './habitacion.model';
import { HabitacionesService } from './habitaciones.service';

@Component({
  selector: 'app-habitacion-detalle',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog, StateView],
  templateUrl: './habitacion-detalle.html',
  styleUrl: './habitacion-detalle.css',
})
export class HabitacionDetalle implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(HabitacionesService);
  private readonly residentesService = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly estadosCama = ESTADOS_CAMA;
  readonly habitacion = signal<Habitacion | null>(null);
  readonly camas = signal<Cama[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly seleccion = signal<Record<string, string>>({});
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly formularioAbierto = signal(false);
  readonly confirmando = signal<Cama | null>(null);
  readonly puedeEditar = signal(this.auth.tienePermiso('habitaciones.editar'));

  private habitacionId = this.route.snapshot.paramMap.get('id') ?? '';
  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      numero: ['', Validators.required],
      estado: ['Libre', Validators.required],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [habitacion, camas, residentes] = await Promise.all([
        this.service.obtener(this.habitacionId),
        this.service.listarCamas(this.habitacionId),
        this.residentesService.listar(),
      ]);
      if (!habitacion) {
        this.error.set('No se encontró la habitación o no pertenece a tu residencia.');
        return;
      }
      this.habitacion.set(habitacion);
      this.camas.set(camas);
      this.residentes.set(residentes);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevaCama(): void {
    this.form.reset({ estado: 'Libre' });
    this.formularioAbierto.set(true);
  }

  async guardarCama(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosCama = this.form.value;
    const errorValidacion = validarCama(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.guardando.set(true);
    try {
      await this.service.crearCama(this.habitacionId, datos);
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  cambiarEstadoCama(cama: Cama, event: Event): void {
    const estado = (event.target as HTMLSelectElement).value as EstadoCama;
    void this.service.actualizarCama(cama.id, { estado }).then(() => this.cargar()).catch((e: Error) => this.error.set(e.message));
  }

  seleccionar(camaId: string, event: Event): void {
    const valor = (event.target as HTMLSelectElement).value;
    this.seleccion.update((actual) => ({ ...actual, [camaId]: valor }));
  }

  residentesDisponibles(cama: Cama): Residente[] {
    return this.residentes().filter((r) =>
      r.estado === 'Activo' && (!r.habitacionId || r.habitacionId === cama.habitacionId));
  }

  nombreResidente(residenteId: string): string {
    const residente = this.residentes().find((r) => r.id === residenteId);
    return residente ? `${residente.apellido}, ${residente.nombre}` : '—';
  }

  async asignar(cama: Cama): Promise<void> {
    const residenteId = this.seleccion()[cama.id];
    if (!residenteId) {
      this.error.set('Seleccioná un residente antes de asignar la cama.');
      return;
    }

    this.error.set('');
    try {
      await this.service.asignarResidente(cama.id, residenteId);
      this.seleccion.update((actual) => ({ ...actual, [cama.id]: '' }));
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  pedirLiberar(cama: Cama): void {
    this.confirmando.set(cama);
  }

  async confirmarLiberar(): Promise<void> {
    const cama = this.confirmando();
    if (!cama) return;

    this.confirmando.set(null);
    this.error.set('');
    try {
      await this.service.liberarCama(cama.id);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }
}
