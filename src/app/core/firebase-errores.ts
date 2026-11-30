/**
 * Traduce errores de Firebase a mensajes claros para el usuario.
 *
 * En el plan Spark no se pueden desplegar Cloud Functions ni usar Cloud Storage.
 * Cuando la app corre en ese entorno, las llamadas fallan con `functions/not-found`
 * o con errores de `storage/*`. En vez de romper la pantalla, mostramos un aviso
 * honesto y conservamos el resto de la funcionalidad.
 *
 * También normaliza errores de Cloud Firestore (`permission-denied`,
 * `resource-exhausted`, `unavailable`, `failed-precondition`) para que el usuario
 * entienda la causa real de una operación que falla contra la base de datos.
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

/** Detecta errores de Cloud Firestore mezclando el código y el mensaje. */
export function esErrorDeFirestore(error: unknown): boolean {
  const codigo = codigoFirebase(error);
  if (!codigo) return false;
  const mensaje = String((error as { message?: string } | null)?.message ?? '').toLowerCase();
  return (
    codigo.startsWith('firestore/') ||
    ['permission-denied', 'resource-exhausted', 'unavailable', 'failed-precondition', 'already-exists'].includes(codigo) ||
    mensaje.includes('firestore')
  );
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

/** Devuelve un Error listo para mostrar cuando falla una operación contra Cloud Firestore. */
export function normalizarErrorFirestore(error: unknown, accion: string): Error {
  if (esErrorDeFirestore(error)) {
    const codigo = codigoFirebase(error);
    const detalle = String((error as { message?: string } | null)?.message ?? '').trim();
    if (codigo === 'permission-denied') {
      return new Error(`${accion}: no tenés permisos para esta operación sobre la residencia.`);
    }
    if (codigo === 'resource-exhausted') {
      return new Error(`${accion}: cuota de Firestore agotada (plan Spark: 1 GiB de almacenamiento y 50k lecturas / 20k escrituras diarias).`);
    }
    if (codigo === 'unavailable') {
      return new Error(`${accion}: sin conexión con Cloud Firestore (revisá la red o reintentá).`);
    }
    if (codigo === 'failed-precondition') {
      return new Error(`${accion}: la operación no está disponible para este documento en este momento.`);
    }
    if (detalle) return new Error(detalle);
  }
  const mensaje = String((error as { message?: string } | null)?.message ?? '').trim();
  return new Error(mensaje || `No se pudo completar: ${accion}.`);
}
