/**
 * Comprobación defensiva en cliente. No reemplaza a las reglas de Firestore:
 * sirve para fallar temprano y evitar operaciones con documentos de otra residencia.
 */
export function confirmarResidencia(
  datos: unknown,
  residenciaId: string,
  entidad: string
): void {
  const residenciaDocumento = (datos as Record<string, unknown> | null)?.['residenciaId'];

  if (!datos || residenciaDocumento !== residenciaId) {
    throw new Error(`${entidad.charAt(0).toUpperCase()}${entidad.slice(1)} no pertenece a tu residencia.`);
  }
}
