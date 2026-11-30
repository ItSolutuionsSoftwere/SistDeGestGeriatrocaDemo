import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Largo máximo razonable para una URL de imagen guardada en Firestore. */
export const LOGO_URL_MAX = 2048;

/**
 * Acepta vacío (sin logo) o una URL absoluta http/https válida.
 *
 * En el plan Spark no hay Cloud Storage, así que el logo se configura con una
 * URL pública. Se rechazan `javascript:`, `data:`, rutas relativas y URLs con
 * credenciales embebidas para evitar usos indebidos en `<img src>`.
 */
export function esLogoUrlValida(valor: string): boolean {
  const texto = valor.trim();
  if (texto === '') return true;
  if (texto.length > LOGO_URL_MAX) return false;

  try {
    const url = new URL(texto);
    if (url.username !== '' || url.password !== '') return false;
    const host = url.hostname;
    // Producción se sirve por HTTPS: un logo http se bloquearía por contenido mixto.
    // Se permite http solo para desarrollo local.
    if (url.protocol === 'http:') return host === 'localhost' || host === '127.0.0.1';
    if (url.protocol !== 'https:') return false;
    return host === 'localhost' || host === '127.0.0.1' || host.includes('.');
  } catch {
    return false;
  }
}

/** Validador de Angular: vacío es válido; cualquier otro valor debe ser una URL http/https. */
export function validarLogoUrl(control: AbstractControl): ValidationErrors | null {
  return esLogoUrlValida(String(control.value ?? '')) ? null : { logoUrl: true };
}
