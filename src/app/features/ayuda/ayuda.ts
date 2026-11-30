import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BrandingService } from '../../core/services/branding.service';
import { WhatsappIcon } from '../../shared/components/whatsapp-icon/whatsapp-icon';
import { CONTACTO_SOPORTE, NOVEDADES, SECCIONES_MANUAL } from './ayuda.model';

@Component({
  selector: 'app-ayuda',
  standalone: true,
  imports: [WhatsappIcon, RouterLink],
  templateUrl: './ayuda.html',
  styleUrl: './ayuda.css',
})
export class Ayuda {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);
  readonly esDesarrollador = computed(() => this.auth.esDesarrollador());
  readonly contactoResidencia = computed(() => this.branding.datos());
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly secciones = SECCIONES_MANUAL;
  readonly novedades = NOVEDADES;
  readonly contacto = CONTACTO_SOPORTE;
  readonly whatsappUrl = `https://wa.me/${CONTACTO_SOPORTE.whatsapp}`;
}
