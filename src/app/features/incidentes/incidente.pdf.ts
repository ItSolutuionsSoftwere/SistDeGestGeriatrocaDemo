import { jsPDF } from 'jspdf';
import { DISCLAIMER_INCIDENTES, Incidente } from './incidente.model';

export interface DatosPdfIncidente {
  incidente: Incidente;
  residenteNombre: string;
  residenciaNombre: string;
  generadoPor: string;
}

/** Informe individual generado en el navegador, sin dependencias de servidor. */
export function construirIncidentePdf(datos: DatosPdfIncidente): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  const margen = 16;
  let y = 18;

  const salto = (altura: number) => {
    if (y + altura > 276) {
      doc.addPage();
      y = 18;
    }
  };

  const linea = (texto: string, tamano = 10, negrita = false, color?: [number, number, number]) => {
    doc.setFont('helvetica', negrita ? 'bold' : 'normal');
    doc.setFontSize(tamano);
    if (color) doc.setTextColor(...color);
    const partes = doc.splitTextToSize(texto, ancho - margen * 2) as string[];
    salto(partes.length * (tamano * 0.42));
    doc.text(partes, margen, y);
    y += partes.length * (tamano * 0.42) + 1.5;
  };

  const bloque = (titulo: string, valor: string) => {
    salto(7);
    linea(titulo, 8, true, [135, 58, 40]);
    linea(valor || '—', 9);
    y += 1.5;
  };

  const i = datos.incidente;
  doc.setTextColor(135, 58, 40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Informe individual de incidente', margen, y);
  y += 9;

  linea(`${datos.residenciaNombre || 'Residencia geriátrica'}`, 11, true, [55, 42, 34]);
  linea(`Identificador: ${i.codigo}`, 9);
  linea(`Generado el: ${new Date().toLocaleString('es-AR')} por ${datos.generadoPor || '—'}`, 8);
  y += 3;
  doc.setDrawColor(232, 213, 193);
  doc.line(margen, y, ancho - margen, y);
  y += 6;

  bloque('Tipo de incidente', i.tipo);
  bloque('Prioridad', i.prioridad);
  bloque('Estado', i.estado);
  bloque('Residente involucrado', datos.residenteNombre || i.residenteNombre || '—');
  bloque('Fecha y hora del incidente', `${i.fecha} ${i.hora}`);
  bloque('Lugar', i.lugar);
  bloque('Descripción', i.descripcion);
  bloque('Personal interviniente', i.intervinientes.join(', '));
  bloque('Testigos', i.testigos);
  bloque('Medidas tomadas', i.medidasTomadas);
  bloque('Comunicación con familiares', i.familiaresNotificados
    ? `${i.familiaresDetalle || '—'} (${i.familiaresNotificadoPor || '—'} · ${i.familiaresNotificadoEn || '—'})`
    : 'No registrada');
  bloque('Profesional interviniente', i.profesionalNombre || '—');
  bloque('Derivación médica', i.derivacionMedica
    ? `${i.derivacionDetalle || '—'} · Destino: ${i.derivacionDestino || '—'}`
    : 'No corresponde');
  bloque('Seguimiento', i.seguimiento);
  bloque('Registrado por', `${i.autorNombre} · ${i.createdAt}`);
  bloque('Última corrección', i.updatedAt ? `${i.updatedBy || '—'} · ${i.updatedAt}` : 'Sin correcciones');

  if (i.correcciones.length) {
    salto(8);
    linea('Historial de correcciones', 9, true, [135, 58, 40]);
    for (const c of i.correcciones) {
      linea(`${c.fecha} · ${c.usuarioNombre} · ${c.campo}`, 8, true);
      linea(`Antes: ${c.antes || '—'}`, 8);
      linea(`Después: ${c.despues || '—'}`, 8);
      y += 1;
    }
  }

  salto(12);
  y += 2;
  doc.setDrawColor(232, 213, 193);
  doc.line(margen, y, ancho - margen, y);
  y += 5;
  linea(DISCLAIMER_INCIDENTES, 7, false, [118, 90, 73]);
  return doc;
}
