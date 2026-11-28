import { Injectable, signal } from '@angular/core';

export interface BrandingResidencia {
  nombre: string;
  nombreSistema: string;
  subtitulo: string;
  logoUrl: string;
  telefono: string;
  email: string;
  direccion: string;
}

const LOGO_POR_DEFECTO = 'branding/logo.svg';

export const NOMBRE_SISTEMA_DEFECTO = 'Sistema de gestión y administración para residencias geriátricas';

const BRANDING_LOCAL: BrandingResidencia = {
  nombre: 'Residencia Geriátrica',
  nombreSistema: NOMBRE_SISTEMA_DEFECTO,
  subtitulo: 'Gestión integral del cuidado',
  logoUrl: LOGO_POR_DEFECTO,
  telefono: '',
  email: '',
  direccion: '',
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
