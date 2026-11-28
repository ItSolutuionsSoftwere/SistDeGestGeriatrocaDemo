/** Textos de saludo que se pueden personalizar desde Configuración. */
export interface SaludosPersonalizados {
  manana?: string;
  tarde?: string;
  noche?: string;
}

export const SALUDOS_DEFECTO: Required<SaludosPersonalizados> = {
  manana: 'Buenos días',
  tarde: 'Buenas tardes',
  noche: 'Buenas noches',
};

/**
 * Saludo según la hora local del equipo.
 * La configuración puede reemplazar cada franja; si está vacía se usa el texto por defecto.
 */
export function saludoPorHora(hora: number, personalizados: SaludosPersonalizados = {}): string {
  const manana = personalizados.manana?.trim() || SALUDOS_DEFECTO.manana;
  const tarde = personalizados.tarde?.trim() || SALUDOS_DEFECTO.tarde;
  const noche = personalizados.noche?.trim() || SALUDOS_DEFECTO.noche;

  if (hora >= 5 && hora < 12) return manana;
  if (hora >= 12 && hora < 20) return tarde;
  return noche;
}
