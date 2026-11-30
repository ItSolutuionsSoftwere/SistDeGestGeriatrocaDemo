import { Injectable, signal } from '@angular/core';

export interface BrandingResidencia {
  nombre: string;
  razonSocial: string;
  saludoManana: string;
  saludoTarde: string;
  saludoNoche: string;
  nombreSistema: string;
  subtitulo: string;
  sitioWeb: string;
  logoUrl: string;
  telefono: string;
  email: string;
  direccion: string;
  contacto: string;
  nombreCompletoAdministrador: string;
}

export const NOMBRE_SISTEMA_DEFECTO = 'Sistema de gestión y administración para residencias geriátricas';

export const SALUDOS_POR_DEFECTO = {
  saludoManana: 'Buenos días',
  saludoTarde: 'Buenas tardes',
  saludoNoche: 'Buenas noches',
} as const;

const BRANDING_LOCAL: BrandingResidencia = {
  nombre: 'Residencia Geriátrica',
  razonSocial: '',
  ...SALUDOS_POR_DEFECTO,
  nombreSistema: NOMBRE_SISTEMA_DEFECTO,
  subtitulo: 'Gestión integral del cuidado',
  sitioWeb: '',
  logoUrl: '',
  telefono: '',
  email: '',
  direccion: '',
  contacto: '',
  nombreCompletoAdministrador: '',
};

/**
 * Identidad visual de la residencia.
 * Antes del login se lee `public/branding.json` (archivo público sin datos clínicos).
 * Después del login, ConfiguraciónService aplica los datos guardados en Firestore.
 */
@Injectable({ providedIn: 'root' })
export class BrandingService {
  private readonly estado = signal<BrandingResidencia>({ ...BRANDING_LOCAL });

  readonly datos = this.estado.asReadonly();

  constructor() {
    void this.cargarBrandingLocal();
  }

  /** Sin imagen cargada se muestra la marca textual IT / Solutions - Software. */
  get urlLogo(): string {
    return this.estado().logoUrl;
  }

  /** Normaliza la web cargada para que el enlace funcione aunque se pegue sin protocolo. */
  get urlSitioWeb(): string {
    const web = this.estado().sitioWeb.trim();
    if (!web) return '';
    return /^https?:\/\//i.test(web) ? web : `https://${web}`;
  }

  /** Aplica datos ya validados por el servicio de configuración; permite quitar la imagen con un valor vacío. */
  aplicar(datos: Partial<BrandingResidencia>): void {
    this.estado.update((actual) => {
      const siguiente: BrandingResidencia = { ...actual };
      for (const [clave, valor] of Object.entries(datos)) {
        if (typeof valor !== 'string') continue;
        if (clave === 'logoUrl') {
          siguiente.logoUrl = valor.trim() === '' ? '' : valor;
        } else if (valor.trim() !== '') {
          (siguiente as unknown as Record<string, string>)[clave] = valor;
        }
      }
      return siguiente;
    });
  }

  private async cargarBrandingLocal(): Promise<void> {
    try {
      const respuesta = await fetch('/branding.json');
      if (!respuesta.ok) return;
      const datos = (await respuesta.json()) as Partial<BrandingResidencia>;
      this.aplicar(datos);
    } catch {
      // Sin el archivo público se mantiene la identidad por defecto.
    }
  }
}
