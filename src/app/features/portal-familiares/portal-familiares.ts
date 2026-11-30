import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { StateView } from '../../shared/components/state-view/state-view';
import {
  AutorizacionFamiliar, ComunicacionFamiliar, DocumentoAutorizadoFamiliar,
  NotificacionFamiliar, PermisoFamiliar, ResidenteFamiliar, SolicitudAdministrativa, SolicitudVisita,
} from './portal-familiar.model';
import { PortalFamiliaresService } from './portal-familiares.service';

@Component({
  selector: 'app-portal-familiares',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, StateView],
  templateUrl: './portal-familiares.html',
  styleUrl: './portal-familiares.css',
})
export class PortalFamiliares implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly portal = inject(PortalFamiliaresService);
  private readonly auth = inject(AuthService);

  readonly habilitado = signal(false);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly usuarioNombre = computed(() => this.auth.usuario()?.nombre || '');
  readonly infoInstitucional = signal<Record<string, unknown>>({});
  readonly residentes = signal<ResidenteFamiliar[]>([]);
  readonly autorizaciones = signal<AutorizacionFamiliar[]>([]);
  readonly residenteSeleccionado = signal<string>('');
  readonly documentos = signal<DocumentoAutorizadoFamiliar[]>([]);
  readonly visitas = signal<SolicitudVisita[]>([]);
  readonly comunicaciones = signal<ComunicacionFamiliar[]>([]);
  readonly notificaciones = signal<NotificacionFamiliar[]>([]);
  readonly tramites = signal<SolicitudAdministrativa[]>([]);

  readonly permisosActuales = computed(() => {
    const id = this.residenteSeleccionado();
    const autorizacion = this.autorizaciones().find((a) => a.residenteId === id);
    return autorizacion?.permisos ?? [];
  });
  readonly residente = computed(() =>
    this.residentes().find((r) => r.residenteId === this.residenteSeleccionado()) ?? null);

  formVisita!: FormGroup;
  formMensaje!: FormGroup;
  formTramite!: FormGroup;

  ngOnInit(): void {
    this.formVisita = this.fb.group({
      fecha: ['', Validators.required],
      horaInicio: ['10:00', Validators.required],
      horaFin: ['11:00', Validators.required],
      motivo: [''],
    });
    this.formMensaje = this.fb.group({
      asunto: ['', Validators.required],
      mensaje: ['', Validators.required],
    });
    this.formTramite = this.fb.group({
      tipo: ['Consulta administrativa', Validators.required],
      asunto: ['', Validators.required],
      mensaje: ['', Validators.required],
    });
    void this.cargar();
  }

  puede(permiso: PermisoFamiliar): boolean {
    return this.permisosActuales().includes(permiso);
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const habilitado = await this.portal.estaHabilitado();
      this.habilitado.set(habilitado);
      if (!habilitado) { this.cargando.set(false); return; }
      const [info, residentes, autorizaciones] = await Promise.all([
        this.portal.obtenerInfoInstitucional(),
        this.portal.listarMisResidentes(),
        this.portal.listarMisAutorizaciones(),
      ]);
      this.infoInstitucional.set(info);
      this.residentes.set(residentes);
      this.autorizaciones.set(autorizaciones);
      if (residentes.length && !this.residenteSeleccionado()) {
        this.seleccionarResidente(residentes[0].residenteId);
      }
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  async seleccionarResidente(residenteId: string): Promise<void> {
    this.residenteSeleccionado.set(residenteId);
    await this.cargarDetalle();
  }

  async cargarDetalle(): Promise<void> {
    const residenteId = this.residenteSeleccionado();
    if (!residenteId) return;
    try {
      const [documentos, visitas, comunicaciones, notificaciones, tramites] = await Promise.all([
        this.puede('documentos.autorizados') ? this.portal.listarDocumentosAutorizados(residenteId) : Promise.resolve([]),
        this.puede('visitas.consultar') ? this.portal.listarVisitas(residenteId) : Promise.resolve([]),
        this.puede('comunicaciones') ? this.portal.listarComunicaciones(residenteId) : Promise.resolve([]),
        this.puede('notificaciones') ? this.portal.listarNotificaciones(residenteId) : Promise.resolve([]),
        this.puede('tramites.administrativos') ? this.portal.listarSolicitudesAdministrativas(residenteId) : Promise.resolve([]),
      ]);
      this.documentos.set(documentos);
      this.visitas.set(visitas);
      this.comunicaciones.set(comunicaciones);
      this.notificaciones.set(notificaciones);
      this.tramites.set(tramites);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  async solicitarVisita(): Promise<void> {
    const residente = this.residente();
    if (!residente || this.formVisita.invalid) { this.formVisita.markAllAsTouched(); return; }
    this.guardando.set(true);
    try {
      await this.portal.solicitarVisita({
        residenteId: residente.residenteId, residenteNombre: residente.nombreCompleto, ...this.formVisita.value,
      });
      this.formVisita.reset({ horaInicio: '10:00', horaFin: '11:00' });
      await this.cargarDetalle();
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.guardando.set(false); }
  }

  async enviarMensaje(): Promise<void> {
    const residente = this.residente();
    if (!residente || this.formMensaje.invalid) { this.formMensaje.markAllAsTouched(); return; }
    this.guardando.set(true);
    try {
      await this.portal.enviarComunicacion({
        residenteId: residente.residenteId, ...this.formMensaje.value,
      });
      this.formMensaje.reset();
      await this.cargarDetalle();
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.guardando.set(false); }
  }

  async crearTramite(): Promise<void> {
    const residente = this.residente();
    if (!residente || this.formTramite.invalid) { this.formTramite.markAllAsTouched(); return; }
    this.guardando.set(true);
    try {
      await this.portal.crearSolicitudAdministrativa({
        residenteId: residente.residenteId, residenteNombre: residente.nombreCompleto, ...this.formTramite.value,
      });
      this.formTramite.reset({ tipo: 'Consulta administrativa' });
      await this.cargarDetalle();
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.guardando.set(false); }
  }

  async marcarLeida(notificacion: NotificacionFamiliar): Promise<void> {
    try { await this.portal.marcarNotificacionLeida(notificacion.id); await this.cargarDetalle(); }
    catch (e: unknown) { this.error.set((e as Error).message); }
  }

  cerrarSesion(): void {
    void this.auth.logout();
  }
}
