/**
 * Traduce errores de Firebase a mensajes claros para el usuario.
 *
 * En el plan Spark no se pueden desplegar Cloud Functions ni usar Cloud Storage.
 * Cuando la app corre en ese entorno, las llamadas fallan con `functions/not-found`
 * o con errores de `storage/*`. En vez de romper la pantalla, mostramos un aviso
 * honesto y conservamos el resto de la funcionalidad.
 */

const FUNCION_NO_DISPONIBLE = ['functions/not-found', 'functions/unimplemented'];

export function codigoFirebase(error: unknown): string {
  return String((error as { code?: string } | null)?.code ?? '');
}

export function esFuncionNoDisponible(error: unknown): boolean {
  return FUNCION_NO_DISPONIBLE.includes(codigoFirebase(error));
}

export function esErrorDeStorage(error: unknown): boolean {
  return codigoFirebase(error).startsWith('storage/');
}

/** Devuelve un Error listo para mostrar, sin perder el mensaje de negocio de las Functions. */
export function normalizarErrorFuncion(error: unknown, accion: string): Error {
  if (esFuncionNoDisponible(error)) {
    return new Error(`${accion}: función no disponible en este entorno (requiere Cloud Functions, fuera del plan Spark).`);
  }
  const mensaje = String((error as { message?: string } | null)?.message ?? '').trim();
  return new Error(mensaje || `No se pudo completar: ${accion}.`);
}

/** Devuelve un Error listo para mostrar cuando falla una subida a Storage. */
export function normalizarErrorStorage(error: unknown, accion: string): Error {
  if (esErrorDeStorage(error)) {
    return new Error(`${accion}: no se pudo subir el archivo. Firebase Storage no está disponible en el plan Spark o no tenés permiso.`);
  }
  const mensaje = String((error as { message?: string } | null)?.message ?? '').trim();
  return new Error(mensaje || `No se pudo completar: ${accion}.`);
}
