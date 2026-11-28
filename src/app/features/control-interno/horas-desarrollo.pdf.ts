import { jsPDF } from 'jspdf';
import {
  RegistroHoraDesarrollo,
  formatearDuracion,
  formatearMonto,
  minutosRegistro,
  valorEstimado,
} from './hora-desarrollo.model';

export interface DatosInformeHoras {
  proyecto: string;
  desde: string;
  hasta: string;
  registros: readonly RegistroHoraDesarrollo[];
  totalMinutos: number;
  valorHora: number;
  moneda: string;
  porActividad: readonly { clave: string; minutos: number }[];
  generadoEl: string;
}

const ACLARACION = 'Valor estimativo del tiempo de desarrollo. Importe informativo interno, '
  + 'no constituye una operación comercial.';

/** Arma el PDF sin dependencias de servidor: el informe se genera en el navegador. */
export function construirInformePdf(datos: DatosInformeHoras): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  let y = 18;

  const salto = (altura: number) => {
    if (y + altura > 275) {
      doc.addPage();
      y = 18;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(135, 58, 40);
  doc.text('Registro de horas de desarrollo', 16, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(90, 68, 54);
  doc.text(`Proyecto: ${datos.proyecto || 'Todos los proyectos'}`, 16, y);
  y += 5;
  doc.text(`Período: ${datos.desde || 'Inicio'} a ${datos.hasta || 'Fecha actual'}`, 16, y);
  y += 5;
  doc.text(`Generado el: ${datos.generadoEl}`, 16, y);
  y += 9;

  doc.setDrawColor(232, 213, 193);
  doc.line(16, y - 3, ancho - 16, y - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(55, 42, 34);
  doc.text('Fecha', 16, y);
  doc.text('Proyecto / módulo', 38, y);
  doc.text('Actividad', 100, y);
  doc.text('Descripción', 137, y);
  doc.text('Tiempo', ancho - 16, y, { align: 'right' });
  y += 2;
  doc.line(16, y, ancho - 16, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  for (const registro of datos.registros) {
    const detalle = `${registro.proyecto} · ${registro.modulo}`;
    const descripcion = registro.descripcion.length > 70
      ? `${registro.descripcion.slice(0, 67)}...`
      : registro.descripcion;
    const lineas = Math.max(
      doc.splitTextToSize(detalle, 58).length,
      doc.splitTextToSize(descripcion, 45).length
    );
    salto(lineas * 4 + 4);

    doc.text(registro.fecha, 16, y);
    doc.text(doc.splitTextToSize(detalle, 58), 38, y);
    doc.text(doc.splitTextToSize(registro.actividad, 33), 100, y);
    doc.text(doc.splitTextToSize(descripcion, 45), 137, y);
    doc.text(
      registro.estado === 'Finalizado' ? formatearDuracion(minutosRegistro(registro)) : 'Pendiente',
      ancho - 16,
      y,
      { align: 'right' }
    );
    y += lineas * 4 + 3;
    doc.setDrawColor(243, 230, 217);
    doc.line(16, y - 1, ancho - 16, y - 1);
  }

  salto(38);
  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(135, 58, 40);
  doc.text(`Total general: ${formatearDuracion(datos.totalMinutos)}`, 16, y);
  y += 6;
  doc.setFontSize(9);
  doc.setTextColor(55, 42, 34);
  doc.text(`Valor de referencia por hora: ${formatearMonto(datos.valorHora, datos.moneda)}`, 16, y);
  y += 5;
  doc.text(`Valor estimativo: ${formatearMonto(valorEstimado(datos.totalMinutos, datos.valorHora), datos.moneda)}`, 16, y);
  y += 7;

  if (datos.porActividad.length) {
    doc.setFontSize(8);
    for (const item of datos.porActividad) {
      salto(4);
      doc.text(`${item.clave}: ${formatearDuracion(item.minutos)}`, 16, y);
      y += 4;
    }
  }

  salto(18);
  y += 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(118, 90, 73);
  doc.text(doc.splitTextToSize(ACLARACION, ancho - 32), 16, y);

  return doc;
}

/** Genera y descarga el informe; no crea ningún movimiento comercial ni contable. */
export function descargarInformePdf(datos: DatosInformeHoras): void {
  const doc = construirInformePdf(datos);
  const nombre = (datos.proyecto || 'todos-los-proyectos')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'proyecto';
  doc.save(`informe-horas-${nombre}-${datos.hasta || datos.generadoEl.slice(0, 10)}.pdf`);
}
