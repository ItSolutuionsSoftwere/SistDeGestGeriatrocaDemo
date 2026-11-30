// PDF SOLO datos de contacto. No instructivo, no pendientes, no hosting, no login admin, no datos reales/clínicos.
// Profesional, acorde al sistema: Inter/sans-serif -> helvetica en jsPDF; color sistema #a34c33; icono WhatsApp.
const fs = require('node:fs');
const path = require('node:path');
const { jsPDF } = require('jspdf');

const RAIZ = path.resolve(__dirname, '..');
const DOCS = path.join(RAIZ, 'docs');
const COLOR_SISTEMA = [163, 76, 51]; // styles.css --primario #a34c33
const COLOR_TEXTO = [55, 42, 34];
const DESTINO = process.argv[2] || path.join(DOCS, 'INSTRUCTIVO_RESUMIDO.pdf');

function iconoWhatsApp(doc, x, y, size = 5) {
  // Pequeño logo WhatsApp (speech bubble + W) acorde al componente app-whatsapp-icon y color sistema.
  const r = size / 2;
  const cx = x + r;
  const cy = y + r;
  doc.setFillColor(...COLOR_SISTEMA);
  doc.circle(cx, cy, r, 'F');
  // burbuja de chat pequeña
  doc.triangle(cx + r * 0.45, cy + r * 0.55, cx + r * 0.1, cy + r * 0.95, cx + r * 0.75, cy + r * 0.95, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(size * 1.7);
  doc.text('W', cx, cy + size * 0.28, { align: 'center' });
  doc.setTextColor(...COLOR_TEXTO);
}

const doc = new jsPDF({ unit: 'mm', format: 'a4' });
const ancho = doc.internal.pageSize.getWidth();
const cx = ancho / 2;
let y = 58;

doc.setFont('helvetica', 'bold');
doc.setFontSize(18);
doc.setTextColor(...COLOR_SISTEMA);
const titulo = 'SOLUCIONES INTEGRALES EN INFORMÁTICA - PRODUCTOS DE SOFTWARE A MEDIDA';
doc.text(titulo, cx, y, { align: 'center', maxWidth: ancho - 32 });
y += 18;

doc.setFont('helvetica', 'bold');
doc.setFontSize(12);
doc.setTextColor(...COLOR_TEXTO);
doc.text('IT Solutions - Desarrollo de software', cx, y, { align: 'center' });
y += 14;

// Teléfono + pequeño logo WhatsApp (donde antes decía LOGO), acorde al sistema.
doc.setFont('helvetica', 'normal');
doc.setFontSize(13);
doc.setTextColor(...COLOR_TEXTO);
const tel = '3517889788';
const telAncho = doc.getTextWidth(tel);
const icono = 5;
const total = telAncho + icono + 3;
const startX = cx - total / 2;
doc.text(tel, startX, y);
iconoWhatsApp(doc, startX + telAncho + 3, y - icono + 1, icono);
y += 8;

doc.setFont('helvetica', 'normal');
doc.setFontSize(11);
doc.setTextColor(...COLOR_SISTEMA);
doc.text('WhatsApp: wa.me/5493517889788', cx, y, { align: 'center' });

// Sin pendientes, sin hosting, sin instructivo, sin login admin, sin datos reales/clínicos.
fs.mkdirSync(path.dirname(DESTINO), { recursive: true });
fs.writeFileSync(DESTINO, Buffer.from(doc.output('arraybuffer')));
console.log('PDF solo contacto generado:', DESTINO);
