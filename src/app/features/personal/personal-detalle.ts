import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { StateView } from '../../shared/components/state-view/state-view';
import {
  DatosLicencia,
  DatosTurno,
  ESTADOS_LICENCIA,
  EstadoLicencia,
  Licencia,
  Personal,
  TIPOS_LICENCIA,
  TIPOS_TURNO,
  Turno,
  validarLicencia,
  validarTurno,
} from './personal.model';
import { PersonalService } from './personal.service';

@Component({
  selector: 'app-personal-detalle',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog, StateView],
  templateUrl: './personal-detalle.html',
  styleUrl: './personal-detalle.css',
})
export class PersonalDetalle implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(PersonalService);
  private readonly auth = inject(AuthService);

  readonly tiposTurno = TIPOS_TURNO;
  readonly tiposLicencia = TIPOS_LICENCIA;
  readonly estadosLicencia = ESTADOS_LICENCIA;
  readonly item = signal<Personal | null>(null);
  readonly turnos = signal<Turno[]>([]);
  readonly licencias = signal<Licencia[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly turnoAbierto = signal(false);
  readonly licenciaAbierto = signal(false);
  readonly confirmandoTurno = signal<Turno | null>(null);
  readonly confirmandoRechazo = signal<Licencia | null>(null);
  readonly puedeGestionarTurnos = computed(() => this.auth.tienePermiso('personal.editar'));
  readonly esAdministrador = computed(() => this.auth.usuario()?.rol === 'Administrador');

  private personalId = this.route.snapshot.paramMap.get('id') ?? '';
  turnoForm!: FormGroup;
  licenciaForm!: FormGroup;

  ngOnInit(): void {
    this.turnoForm = this.fb.group({
      fecha: ['', Validators.required],
      tipo: ['Mañana', Validators.required],
      horaInicio: ['08:00', Validators.required],
      horaFin: ['16:00', Validators.required],
      notas: [''],
    });
    this.licenciaForm = this.fb.group({
      tipo: ['Vacaciones', Validators.required],
      fechaDesde: ['', Validators.required],
      fechaHasta: ['', Validators.required],
      motivo: ['', Validators.required],
    });
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [item, turnos, licencias] = await Promise.all([
        this.service.obtener(this.personalId),
        this.service.listarTurnos(this.personalId),
        this.service.listarLicencias(this.personalId),
      ]);
      if (!item) {
        this.error.set('No se encontró el agente o no pertenece a tu residencia.');
        return;
      }
      this.item.set(item);
      this.turnos.set(turnos);
      this.licencias.set(licencias);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  async guardarTurno(): Promise<void> {
    this.error.set('');
    if (this.turnoForm.invalid) {
      this.turnoForm.markAllAsTouched();
      return;
    }
    const datos: DatosTurno = this.turnoForm.value;
    const errorValidacion = validarTurno(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.guardando.set(true);
    try {
      await this.service.crearTurno(this.personalId, datos);
      this.turnoAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async guardarLicencia(): Promise<void> {
    this.error.set('');
    if (this.licenciaForm.invalid) {
      this.licenciaForm.markAllAsTouched();
      return;
    }
    const datos: DatosLicencia = { ...this.licenciaForm.value, estado: 'Solicitada' };
    const errorValidacion = validarLicencia(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.guardando.set(true);
    try {
      await this.service.crearLicencia(this.personalId, datos);
      this.licenciaAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async cambiarEstadoLicencia(licencia: Licencia, estado: EstadoLicencia): Promise<void> {
    this.error.set('');
    try {
      await this.service.cambiarEstadoLicencia(this.personalId, licencia.id, estado);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  pedirBorrarTurno(turno: Turno): void {
    this.confirmandoTurno.set(turno);
  }

  async confirmarBorrarTurno(): Promise<void> {
    const turno = this.confirmandoTurno();
    if (!turno) return;
    this.confirmandoTurno.set(null);
    this.error.set('');
    try {
      await this.service.eliminarTurno(this.personalId, turno.id);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  pedirRechazo(licencia: Licencia): void {
    this.confirmandoRechazo.set(licencia);
  }

  async confirmarRechazo(): Promise<void> {
    const licencia = this.confirmandoRechazo();
    if (!licencia) return;
    this.confirmandoRechazo.set(null);
    this.error.set('');
    try {
      await this.service.cambiarEstadoLicencia(this.personalId, licencia.id, 'Rechazada');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }
}
