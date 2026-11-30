import { Injectable, inject } from '@angular/core';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { normalizarErrorStorage } from '../firebase-errores';
import { AuthService } from '../auth/auth.service';
import { BrandingService, NOMBRE_SISTEMA_DEFECTO, SALUDOS_POR_DEFECTO } from './branding.service';

export interface ConfiguracionResidencia {
  id: string;
  nombre: string;
  razonSocial: string;
  saludoManana: string;
  saludoTarde: string;
  saludoNoche: string;
  nombreSistema: string;
  subtitulo: string;
  sitioWeb: string;
  telefono: string;
  email: string;
  direccion: string;
  contacto: string;
  logoUrl: string;
  logoPath: string;
  portalFamiliaresHabilitado: boolean;
  nombreCompletoAdministrador: string;
}

export type DatosConfiguracion = Omit<ConfiguracionResidencia, 'id'>;

const TAMANO_MAXIMO_LOGO = 5 * 1024 * 1024;

@Injectable({ providedIn: 'root' })
export class ConfiguracionService {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);

  async obtener(): Promise<ConfiguracionResidencia> {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');

    const snap = await getDoc(doc(db, 'residencias', id));
    if (snap.exists() && snap.data()['residenciaId'] !== id) {
      throw new Error('La configuración no pertenece a tu residencia.');
    }
    const datos = snap.data() ?? {};

    const config: ConfiguracionResidencia = {
      id,
      nombre: String(datos['nombre'] ?? ''),
      razonSocial: String(datos['razonSocial'] ?? ''),
      saludoManana: String(datos['saludoManana'] ?? SALUDOS_POR_DEFECTO.saludoManana),
      saludoTarde: String(datos['saludoTarde'] ?? SALUDOS_POR_DEFECTO.saludoTarde),
      saludoNoche: String(datos['saludoNoche'] ?? SALUDOS_POR_DEFECTO.saludoNoche),
      nombreSistema: String(datos['nombreSistema'] ?? NOMBRE_SISTEMA_DEFECTO),
      subtitulo: String(datos['subtitulo'] ?? ''),
      sitioWeb: String(datos['sitioWeb'] ?? ''),
      telefono: String(datos['telefono'] ?? ''),
      email: String(datos['email'] ?? ''),
      direccion: String(datos['direccion'] ?? ''),
      contacto: String(datos['contacto'] ?? ''),
      logoUrl: String(datos['logoUrl'] ?? ''),
      logoPath: String(datos['logoPath'] ?? ''),
      portalFamiliaresHabilitado: datos['portalFamiliaresHabilitado'] === true,
      nombreCompletoAdministrador: String(datos['nombreCompletoAdministrador'] ?? ''),
    };
    this.branding.aplicar(config);
    return config;
  }

  async guardar(config: DatosConfiguracion): Promise<void> {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');

    await setDoc(
      doc(db, 'residencias', id),
      {
        ...config,
        residenciaId: id,
        updatedAt: serverTimestamp(),
        updatedBy: this.auth.usuario()?.uid ?? '',
      },
      { merge: true }
    );
    this.branding.aplicar(config);
  }

  /** Sube el logo a la ruta de la residencia del claim; nunca acepta una ruta del formulario. */
  async subirLogo(archivo: File): Promise<{ logoUrl: string; logoPath: string }> {
    const id = this.auth.residenciaId();
    if (!id) throw new Error('No hay una residencia asociada a la sesión.');
    if (!archivo.type.startsWith('image/')) {
      throw new Error('El logo debe ser una imagen.');
    }
    if (archivo.size > TAMANO_MAXIMO_LOGO) {
      throw new Error('El logo no puede superar los 5 MB.');
    }

    const extension = (archivo.name.split('.').pop() ?? 'img').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'img';
    const logoPath = `residencias/${id}/logo-${Date.now()}.${extension}`;
    try {
      const referencia = ref(storage, logoPath);
      await uploadBytes(referencia, archivo, { contentType: archivo.type });
      const logoUrl = await getDownloadURL(referencia);
      return { logoUrl, logoPath };
    } catch (error) {
      throw normalizarErrorStorage(error, 'Subida del logo');
    }
  }
}
