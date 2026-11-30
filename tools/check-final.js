// Valida preparación de producción. No despliega, no publica, no toca datos.
const fs = require('node:fs');
const path = require('node:path');
const RAIZ = path.resolve(__dirname, '..');
const errores = [];

function existe(rel) { return fs.existsSync(path.join(RAIZ, rel)); }
function leer(rel) { return fs.readFileSync(path.join(RAIZ, rel), 'utf8'); }

const env = existe('src/environments/environment.production.ts')
  ? leer('src/environments/environment.production.ts') : '';

if (!existe('src/environments/environment.production.ts')) errores.push('Falta environment.production.ts');
if (env.includes('REEMPLAZAR')) errores.push('environment.production.ts conserva REEMPLAZAR_*');
if (!/\bproduction:\s*true\b/.test(env)) errores.push('production no es true');
if (!/\buseEmulators:\s*false\b/.test(env)) errores.push('useEmulators no es false');
for (const campo of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) {
  const re = new RegExp(`${campo}:\\s*['\"][^'\"]+['\"]`);
  if (!re.test(env)) errores.push(`Falta ${campo}`);
}
if (!existe('.firebaserc')) errores.push('Falta .firebaserc (no versionado)');
if (!existe('firestore.rules')) errores.push('Falta firestore.rules');
if (!existe('storage.rules')) errores.push('Falta storage.rules');
if (!existe('firestore.indexes.json')) errores.push('Falta firestore.indexes.json');
if (!existe('firebase.json')) errores.push('Falta firebase.json');
if (!existe('functions/lib/index.js')) errores.push('Falta functions build; ejecutá npm --prefix functions run build');
if (!existe('dist/gestion-geriatrica/browser/index.html')) errores.push('Falta build web; ejecutá npm run build');

const pkg = JSON.parse(leer('package.json'));
if (pkg.scripts['check:release'] !== 'npm run build && npm test -- --watch=false && npm audit --audit-level=high && npm --prefix functions run build && npm run check:final') {
  // No fallar por formato; sí recomendar.
  console.warn('AVISO: check:release no coincide con la cadena recomendada.');
}

console.log('PREPARACIÓN FINAL: no es prueba de publicación ni de backup.');
console.log('Antes de producción: backup verificado + reglas/índices/functions + autorización + humo.');
if (errores.length) {
  console.error('\nERRORES FINALES:\n- ' + errores.join('\n- '));
  process.exit(1);
}
console.log('check-final OK: producción sin REEMPLAZAR, sin emuladores, reglas, funciones y build presentes.');
