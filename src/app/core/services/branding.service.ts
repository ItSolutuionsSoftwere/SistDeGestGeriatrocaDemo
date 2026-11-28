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
}

const LOGO_POR_DEFECTO = 'branding/logo.svg';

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
  logoUrl: LOGO_POR_DEFECTO,
  telefono: '',
  email: '',
  direccion: '',
  contacto: '',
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

  get urlLogo(): string {
    return this.estado().logoUrl || LOGO_POR_DEFECTO;
  }

  /** Normaliza la web cargada para que el enlace funcione aunque se pegue sin protocolo. */
  get urlSitioWeb(): string {
    const web = this.estado().sitioWeb.trim();
    if (!web) return '';
    return /^https?:\/\//i.test(web) ? web : `https://${web}`;
  }

  /** Aplica datos ya validados por el servicio de configuración. */
  aplicar(datos: Partial<BrandingResidencia>): void {
    const cambios = Object.fromEntries(
      Object.entries(datos).filter(([, valor]) => typeof valor === 'string' && valor.trim() !== '')
    ) as Partial<BrandingResidencia>;
    this.estado.update((actual) => ({ ...actual, ...cambios }));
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
