import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { BrandingService } from '../core/services/branding.service';
import { ConfiguracionService } from '../core/services/configuracion.service';
import { LicenciaService } from '../core/licencia/licencia.service';
import { NotificacionInterna, NotificacionesService } from '../core/services/notificaciones.service';
import { FECHA_VERSION_SISTEMA, VERSION_SISTEMA } from '../core/version';
import { WhatsappIcon } from '../shared/components/whatsapp-icon/whatsapp-icon';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WhatsappIcon],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);
  private readonly configService = inject(ConfiguracionService);
  private readonly licenciaService = inject(LicenciaService);
  private readonly notificacionesService = inject(NotificacionesService);
  private readonly router = inject(Router);
  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly subtituloResidencia = computed(() => this.branding.datos().subtitulo || 'Gestión geriátrica');
  readonly puedeVerUsuarios = computed(() => this.auth.tienePermiso('usuarios.ver'));
  readonly puedeVerNovedades = computed(() => this.auth.tienePermiso('novedades.ver'));
  readonly puedeVerIncidentes = computed(() => this.auth.tienePermiso('incidentes.ver'));
  readonly puedeVerAgenda = computed(() => this.auth.tienePermiso('agenda.ver'));
  readonly puedeVerDocumentos = computed(() => this.auth.tienePermiso('documentos.ver'));
  readonly puedeAdminPortalFamiliares = computed(() => this.auth.tienePermiso('portal-familiares.admin'));
  readonly puedeVerAuditoria = computed(() => this.auth.tienePermiso('auditoria.ver'));
  readonly puedeVerPlanes = computed(() => this.auth.tienePermiso('planes.ver'));
  readonly esPersonalITs = computed(() => this.auth.esPersonalITs());
  readonly licencia = this.licenciaService.licencia;
  readonly licenciaVencida = this.licenciaService.vencida;
  readonly diasDemo = this.licenciaService.diasRestantes;
  readonly logoUrl = computed(() => this.branding.urlLogo);
  readonly notificaciones = signal<NotificacionInterna[]>([]);
  readonly panelNotificaciones = signal(false);
  readonly cantidadNotificaciones = computed(() => this.notificaciones().length);
  readonly versionSistema = VERSION_SISTEMA;
  readonly fechaVersionSistema = FECHA_VERSION_SISTEMA;

  ngOnInit(): void {
    // Aplica la configuración guardada en Firestore apenas se abre el sistema.
    void this.configService.obtener().catch(() => {});
    void this.licenciaService.cargar();
    void this.cargarNotificaciones();
  }

  async cargarNotificaciones(): Promise<void> {
    try {
      this.notificaciones.set(await this.notificacionesService.listarNoLeidas());
    } catch {
      this.notificaciones.set([]);
    }
  }

  async toggleNotificaciones(): Promise<void> {
    const abrir = !this.panelNotificaciones();
    this.panelNotificaciones.set(abrir);
    this.cerrarMenu();
    if (abrir) await this.cargarNotificaciones();
  }

  async marcarNotificacionLeida(notificacion: NotificacionInterna): Promise<void> {
    try {
      await this.notificacionesService.marcarLeida(notificacion.id);
      await this.cargarNotificaciones();
    } catch {
      // Si falla, la notificación sigue visible para reintentar.
    }
  }

  async verNotificacion(notificacion: NotificacionInterna): Promise<void> {
    await this.marcarNotificacionLeida(notificacion);
    this.panelNotificaciones.set(false);
    const destino = notificacion.modulo === 'agenda' ? '/agenda'
      : notificacion.modulo === 'documental' ? '/documentos'
      : '/incidentes';
    await this.router.navigate([destino]);
  }

  toggleMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  @HostListener('document:keydown.escape')
  cerrarMenuConEscape(): void {
    this.cerrarMenu();
    this.panelNotificaciones.set(false);
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.menuAbierto.set(false);
    await this.router.navigate(['/login']);
  }
}
