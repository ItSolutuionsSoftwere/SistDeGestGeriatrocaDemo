import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { BrandingService } from '../core/services/branding.service';
import { ConfiguracionService } from '../core/services/configuracion.service';
import { LicenciaService } from '../core/licencia/licencia.service';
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
  private readonly router = inject(Router);
  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly subtituloResidencia = computed(() => this.branding.datos().subtitulo || 'Gestión geriátrica');
  readonly puedeVerUsuarios = computed(() => this.auth.tienePermiso('usuarios.ver'));
  readonly esPersonalITs = computed(() => this.auth.esPersonalITs());
  readonly licencia = this.licenciaService.licencia;
  readonly licenciaVencida = this.licenciaService.vencida;
  readonly diasDemo = this.licenciaService.diasRestantes;
  readonly logoUrl = computed(() => this.branding.urlLogo);
  readonly versionSistema = VERSION_SISTEMA;
  readonly fechaVersionSistema = FECHA_VERSION_SISTEMA;

  ngOnInit(): void {
    // Aplica la configuración guardada en Firestore apenas se abre el sistema.
    void this.configService.obtener().catch(() => {});
    void this.licenciaService.cargar();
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
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.menuAbierto.set(false);
    await this.router.navigate(['/login']);
  }
}
