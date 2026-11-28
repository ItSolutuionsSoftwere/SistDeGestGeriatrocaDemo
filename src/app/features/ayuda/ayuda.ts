import { Component } from '@angular/core';
import { WhatsappIcon } from '../../shared/components/whatsapp-icon/whatsapp-icon';
import { CONTACTO_SOPORTE, NOVEDADES, SECCIONES_MANUAL } from './ayuda.model';

@Component({
  selector: 'app-ayuda',
  standalone: true,
  imports: [WhatsappIcon],
  templateUrl: './ayuda.html',
  styleUrl: './ayuda.css',
})
export class Ayuda {
  readonly secciones = SECCIONES_MANUAL;
  readonly novedades = NOVEDADES;
  readonly contacto = CONTACTO_SOPORTE;
  readonly whatsappUrl = `https://wa.me/${CONTACTO_SOPORTE.whatsapp}`;
}
