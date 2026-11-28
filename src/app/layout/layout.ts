import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { BrandingService } from '../core/services/branding.service';
import { ThemeService } from '../core/services/theme.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
})
export class Layout {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);
  private readonly themeService = inject(ThemeService);

  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly subtituloResidencia = computed(() => this.branding.datos().subtitulo || 'Gestión geriátrica');
  readonly logoUrl = computed(() => this.branding.urlLogo);
  readonly tema = this.themeService.tema;

  toggleMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  alternarTema(): void {
    this.themeService.alternar();
  }

  async logout(): Promise<void> {
    await this.auth.logout();
  }
}
