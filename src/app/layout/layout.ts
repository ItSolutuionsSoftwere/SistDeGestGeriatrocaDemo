import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { BrandingService } from '../core/services/branding.service';
import { WhatsappIcon } from '../shared/components/whatsapp-icon/whatsapp-icon';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, WhatsappIcon],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);
  private readonly router = inject(Router);
  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly subtituloResidencia = computed(() => this.branding.datos().subtitulo || 'Gestión geriátrica');
  readonly puedeVerUsuarios = computed(() => this.auth.tienePermiso('usuarios.ver'));
  readonly logoUrl = computed(() => this.branding.urlLogo);
  toggleMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.menuAbierto.set(false);
    await this.router.navigate(['/login']);
  }
}
