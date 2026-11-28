import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import {
  AdministracionMedicacion,
  DatosAdministracion,
  DatosIndicacion,
  IndicacionMedicacion,
  VIAS_MEDICACION,
  validarAdministracion,
  validarIndicacion,
} from './medicamento.model';
import { MedicamentosService } from './medicamentos.service';

@Component({
  selector: 'app-medicamentos',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmDialog, SearchField, StateView],
  templateUrl: './medicamentos.html',
  styleUrl: './medicamentos.css',
})
export class Medicamentos implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(MedicamentosService);
  private readonly residentesService = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly vias = VIAS_MEDICACION;
  readonly indicaciones = signal<IndicacionMedicacion[]>([]);
  readonly administraciones = signal<AdministracionMedicacion[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly vista = signal<'indicaciones' | 'administraciones'>('indicaciones');
  readonly textoIndicacion = signal('');
  readonly textoAdministracion = signal('');
  readonly formularioIndicacion = signal(false);
  readonly formularioAdministracion = signal(false);
  readonly indicacionSeleccionada = signal<IndicacionMedicacion | null>(null);
  readonly confirmando = signal<DatosAdministracion | null>(null);
  readonly confirmandoBaja = signal<IndicacionMedicacion | null>(null);
  readonly puedeIndicar = computed(() => this.auth.tienePermiso('medicamentos.editar'));
  readonly puedeAdministrar = computed(() => this.auth.tienePermiso('medicamentos.administrar'));

  readonly activas = computed(() => this.indicaciones().filter((i) => i.activa));

  readonly indicacionesFiltradas = computed(() => {
    const texto = this.textoIndicacion().trim().toLowerCase();
    return texto
      ? this.indicaciones().filter((i) =>
          `${i.residenteNombre} ${i.medicamento} ${i.dosis}`.toLowerCase().includes(texto))
      : this.indicaciones();
  });

  readonly administracionesFiltradas = computed(() => {
    const texto = this.textoAdministracion().trim().toLowerCase();
    return texto
      ? this.administraciones().filter((a) =>
          `${a.residenteNombre} ${a.medicamento} ${a.confirmadoPorNombre}`.toLowerCase().includes(texto))
      : this.administraciones();
  });

  indicacionForm!: FormGroup;
  administracionForm!: FormGroup;

  ngOnInit(): void {
    this.indicacionForm = this.fb.group({
      residenteId: ['', Validators.required],
      medicamento: ['', Validators.required],
      dosis: ['', Validators.required],
      via: ['Oral', Validators.required],
      frecuencia: ['', Validators.required],
      horarios: ['08:00', Validators.required],
      fechaInicio: [new Date().toISOString().slice(0, 10), Validators.required],
      fechaFin: [''],
      observaciones: [''],
    });
    this.administracionForm = this.fb.group({
      indicacionId: ['', Validators.required],
      horario: ['', Validators.required],
      fechaAdministracion: [this.ahoraLocal(), Validators.required],
      observaciones: [''],
    });
    void this.cargar();
  }

  get fi() { return this.indicacionForm.controls; }
  get fa() { return this.administracionForm.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [indicaciones, administraciones, residentes] = await Promise.all([
        this.service.listarIndicaciones(),
        this.service.listarAdministraciones(),
        this.residentesService.listar(),
      ]);
      this.indicaciones.set(indicaciones);
      this.administraciones.set(administraciones);
      this.residentes.set(residentes);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirIndicacion(): void {
    this.indicacionForm.reset({
      via: 'Oral',
      horarios: '08:00',
      fechaInicio: new Date().toISOString().slice(0, 10),
    });
    this.formularioIndicacion.set(true);
  }

  async guardarIndicacion(): Promise<void> {
    this.error.set('');
    if (this.indicacionForm.invalid) {
      this.indicacionForm.markAllAsTouched();
      return;
    }

    const datos: DatosIndicacion = {
      ...this.indicacionForm.value,
      horarios: String(this.fi['horarios'].value ?? '')
        .split(',')
        .map((h) => h.trim())
        .filter((h) => h.length > 0),
    };
    const errorValidacion = validarIndicacion(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    const residente = this.residentes().find((r) => r.id === datos.residenteId);
    if (!residente) {
      this.error.set('El residente seleccionado no está disponible.');
      return;
    }

    this.guardando.set(true);
    try {
      await this.service.crearIndicacion(datos, `${residente.apellido}, ${residente.nombre}`);
      this.formularioIndicacion.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirBaja(indicacion: IndicacionMedicacion): void {
    this.confirmandoBaja.set(indicacion);
  }

  async confirmarBaja(): Promise<void> {
    const indicacion = this.confirmandoBaja();
    if (!indicacion) return;
    this.confirmandoBaja.set(null);
    this.error.set('');
    try {
      await this.service.desactivarIndicacion(indicacion.id);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  abrirAdministracion(indicacion?: IndicacionMedicacion): void {
    this.administracionForm.reset({
      indicacionId: indicacion?.id ?? '',
      horario: indicacion?.horarios[0] ?? '',
      fechaAdministracion: this.ahoraLocal(),
    });
    this.indicacionSeleccionada.set(indicacion ?? null);
    this.formularioAdministracion.set(true);
  }

  seleccionarIndicacion(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const indicacion = this.activas().find((i) => i.id === id) ?? null;
    this.indicacionSeleccionada.set(indicacion);
    this.administracionForm.patchValue({ horario: indicacion?.horarios[0] ?? '' });
  }

  /** Prepara el registro pero NO lo guarda: requiere confirmación explícita. */
  prepararAdministracion(): void {
    this.error.set('');
    if (this.administracionForm.invalid) {
      this.administracionForm.markAllAsTouched();
      return;
    }

    const indicacion = this.indicacionSeleccionada();
    if (!indicacion) {
      this.error.set('Seleccioná una indicación activa.');
      return;
    }

    const datos: DatosAdministracion = {
      residenteId: indicacion.residenteId,
      residenteNombre: indicacion.residenteNombre,
      indicacionId: indicacion.id,
      medicamento: indicacion.medicamento,
      dosis: indicacion.dosis,
      horarioProgramado: String(this.fa['horario'].value),
      fechaAdministracion: String(this.fa['fechaAdministracion'].value),
      observaciones: String(this.fa['observaciones'].value ?? ''),
    };

    const errorValidacion = validarAdministracion(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.confirmando.set(datos);
  }

  async confirmarAdministracion(): Promise<void> {
    const datos = this.confirmando();
    if (!datos) return;
    this.confirmando.set(null);

    this.guardando.set(true);
    try {
      await this.service.registrarAdministracion(datos);
      this.formularioAdministracion.set(false);
      this.indicacionSeleccionada.set(null);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  private ahoraLocal(): string {
    const fecha = new Date();
    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
    return fecha.toISOString().slice(0, 16);
  }
}
