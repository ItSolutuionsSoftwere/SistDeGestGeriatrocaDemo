// Genera docs/CONTROL_INTERNO.pdf y docs/CONTROL_INTERNO_DATOS.json desde el emulador local.
const fs = require('node:fs');
const path = require('node:path');
const { jsPDF } = require('jspdf');

const RAIZ = path.resolve(__dirname, '..');
const DOCS = path.join(RAIZ, 'docs');
const ADMIN = require(path.join(RAIZ, 'functions/node_modules/firebase-admin'));

process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

function normalizar(valor) {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === 'object' && typeof valor.toDate === 'function') {
    return valor.toDate().toISOString();
  }
  if (Array.isArray(valor)) return valor.map(normalizar);
  if (typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([clave, v]) => [clave, normalizar(v)]));
  }
  return valor;
}

async function exportarDatos() {
  ADMIN.initializeApp({ projectId: 'demo-geriatrico' });
  const db = ADMIN.firestore();
  const colecciones = [
    'horasDesarrollo',
    'configuracionDesarrollo',
    'licencias',
    'credencialesLicencia',
  ];
  const datos = {
    proyecto: 'demo-geriatrico',
    generadoEl: new Date().toISOString(),
    advertencia: 'Credencial hasheada: salt y hash se omiten. No son datos clínicos ni reales.',
    colecciones: {},
  };

  for (const nombre of colecciones) {
    const snap = await db.collection(nombre).get();
    datos.colecciones[nombre] = snap.docs.map((doc) => {
      const limpio = normalizar(doc.data());
      if (nombre === 'credencialesLicencia') {
        delete limpio.salt;
        delete limpio.hash;
        limpio.hash = '[omitido]';
      }
      return { id: doc.id, ...limpio };
    });
  }

  fs.writeFileSync(
    path.join(DOCS, 'CONTROL_INTERNO_DATOS.json'),
    JSON.stringify(datos, null, 2) + '\n'
  );
  return datos;
}

function construirPdf(markdown, datos) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  let y = 18;
  let enCodigo = false;

  const nuevaPaginaSi = (altura) => {
    if (y + altura > 278) {
      doc.addPage();
      y = 18;
    }
  };

  const escribir = (texto, opciones = {}) => {
    const { size = 10, bold = false, color = [55, 42, 34], indent = 0, espacio = 4 } = opciones;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lineas = doc.splitTextToSize(texto || '', ancho - 32 - indent);
    const altura = lineas.length * (size * 0.42) + espacio;
    nuevaPaginaSi(altura);
    doc.text(lineas, 16 + indent, y);
    y += altura;
  };

  for (const lineaOriginal of markdown.split('\n')) {
    const linea = lineaOriginal.replace(/\s+$/, '');
    if (linea.startsWith('```')) {
      enCodigo = !enCodigo;
      continue;
    }
    if (!linea.trim()) {
      y += 2;
      continue;
    }
    if (linea.startsWith('# ')) {
      escribir(linea.slice(2), { size: 18, bold: true, color: [135, 58, 40], espacio: 8 });
    } else if (linea.startsWith('## ')) {
      escribir(linea.slice(3), { size: 13, bold: true, color: [135, 58, 40], espacio: 6 });
    } else if (linea.startsWith('### ')) {
      escribir(linea.slice(4), { size: 11, bold: true, color: [93, 68, 54], espacio: 5 });
    } else if (linea.startsWith('- ')) {
      escribir('• ' + linea.slice(2), { size: 9.5, indent: 3, espacio: 2 });
    } else if (linea.startsWith('> ')) {
      escribir(linea.slice(2), { size: 9.5, color: [135, 58, 40], indent: 3, espacio: 2 });
    } else if (enCodigo) {
      escribir(linea, { size: 8, color: [93, 68, 54], indent: 3, espacio: 1 });
    } else {
      escribir(linea, { size: 9.5, espacio: 3 });
    }
  }

  const apendice = [
    '',
    'Datos actuales del modulo (exportados del emulador)',
    '----------------------------------------------------',
  ];
  for (const linea of apendice) escribir(linea, { size: 12, bold: true, color: [135, 58, 40] });

  for (const [coleccion, documentos] of Object.entries(datos.colecciones)) {
    escribir(`${coleccion} (${documentos.length})`, { size: 11, bold: true, color: [93, 68, 54], espacio: 5 });
    for (const documento of documentos) {
      escribir(JSON.stringify(documento), { size: 8, indent: 3, espacio: 2 });
    }
  }

  escribir(
    'El archivo docs/CONTROL_INTERNO_DATOS.json contiene la misma informacion en formato importable.',
    { size: 9, color: [118, 90, 73], espacio: 2 }
  );

  const paginas = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= paginas; pagina++) {
    doc.setPage(pagina);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(118, 90, 73);
    doc.text(`Control interno · IT Solutions · 1.11.0 · Pagina ${pagina}/${paginas}`, 16, 288);
  }

  return doc;
}

(async () => {
  const markdown = fs.readFileSync(path.join(DOCS, 'CONTROL_INTERNO.md'), 'utf8');
  const datos = await exportarDatos();
  const pdf = construirPdf(markdown, datos);
  const destino = path.join(DOCS, 'CONTROL_INTERNO.pdf');
  fs.writeFileSync(destino, Buffer.from(pdf.output('arraybuffer')));
  console.log('PDF generado:', destino);
  console.log('Datos exportados:', path.join(DOCS, 'CONTROL_INTERNO_DATOS.json'));
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
