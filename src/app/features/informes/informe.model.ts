export type TipoInforme =
  | 'residentes' | 'ocupacion' | 'ingresos' | 'egresos'
  | 'cuidados' | 'evolucion' | 'alimentacion'
  | 'medicacion' | 'controles-pendientes'
  | 'incidentes' | 'visitas'
  | 'personal' | 'turnos'
  | 'actividades'
  | 'documentacion'
  | 'cargos' | 'pagos' | 'finanzas'
  | 'compras-stock';

export interface ColumnaInforme {
  clave: string;
  titulo: string;
}

export type FilaInforme = Record<string, string>;

export interface MetadatosInforme {
  titulo: string;
  residencia: string;
  nombreSistema?: string;
  logoUrl?: string;
  generado: string;
  periodo: string;
  usuario: string;
}

/** Evita CSV injection y separa con `;`. */
export function escaparCsv(valor: string): string {
  let texto = String(valor ?? '');
  if (/^[=+\-@]/.test(texto)) texto = `'${texto}`;
  return `"${texto.replaceAll('"', '""')}"`;
}

export function aCsv(columnas: ColumnaInforme[], filas: FilaInforme[], meta?: MetadatosInforme): string {
  const encabezado = columnas.map((c) => escaparCsv(c.titulo)).join(';');
  const cuerpo = filas.map((fila) =>
    columnas.map((c) => escaparCsv(String(fila[c.clave] ?? ''))).join(';'));
  const cabecera = meta ? [
    `Residencia;${escaparCsv(meta.residencia)}`, `Sistema;${escaparCsv(meta.nombreSistema ?? '')}`,
    `Logo institucional;${escaparCsv(meta.logoUrl ?? '')}`, `Informe;${escaparCsv(meta.titulo)}`,
    `Fecha de generación;${escaparCsv(meta.generado)}`, `Período;${escaparCsv(meta.periodo)}`, `Usuario;${escaparCsv(meta.usuario)}`, '',
  ] : [];
  return `\uFEFF${[...cabecera, encabezado, ...cuerpo].join('\r\n')}`;
}

export function escaparXml(valor: string): string {
  return String(valor ?? '')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

/** Excel-compatible SpreadsheetML `.xls`, sin dependencias nuevas. */
export function aExcel(columnas: ColumnaInforme[], filas: FilaInforme[], titulo = 'Informe', meta?: MetadatosInforme): string {
  const filaXml = (celdas: string[]) =>
    `<Row>${celdas.map((c) => `<Cell><Data ss:Type="String">${escaparXml(c)}</Data></Cell>`).join('')}</Row>`;
  const metaRows = meta ? [
    [`Residencia`, meta.residencia], [`Sistema`, meta.nombreSistema ?? ''], [`Logo institucional`, meta.logoUrl ?? ''],
    [`Informe`, meta.titulo], [`Fecha de generación`, meta.generado], [`Período`, meta.periodo], [`Usuario`, meta.usuario], [''],
  ] : [];
  return `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Worksheet ss:Name="${escaparXml(titulo.slice(0, 30) || 'Informe')}"><Table>
${metaRows.map(filaXml).join('\n')}
${filaXml(columnas.map((c) => c.titulo))}
${filas.map((fila) => filaXml(columnas.map((c) => String(fila[c.clave] ?? '')))).join('\n')}
</Table></Worksheet></Workbook>`;
}
