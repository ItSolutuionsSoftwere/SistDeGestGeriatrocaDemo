export type TipoInforme = 'residentes' | 'ocupacion' | 'cargos' | 'pagos' | 'cuidados' | 'administraciones';

export interface ColumnaInforme {
  clave: string;
  titulo: string;
}

export type FilaInforme = Record<string, string>;

export function escaparCsv(valor: string): string {
  return `"${valor.replaceAll('"', '""')}"`;
}

export function aCsv(columnas: ColumnaInforme[], filas: FilaInforme[]): string {
  const encabezado = columnas.map((c) => escaparCsv(c.titulo)).join(';');
  const cuerpo = filas.map((fila) =>
    columnas.map((c) => escaparCsv(String(fila[c.clave] ?? ''))).join(';'));
  return `\uFEFF${[encabezado, ...cuerpo].join('\r\n')}`;
}
