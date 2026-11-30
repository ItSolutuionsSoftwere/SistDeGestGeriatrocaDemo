// Publicación para el plan SPARK: Hosting + Firestore (reglas e índices).
// No despliega Cloud Functions (requieren Blaze) ni Cloud Storage (no disponible en Spark).
// Requiere backup verificado + CONFIRM_PRODUCTION + CONFIRM_BACKUP_VERIFIED.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const RAIZ = path.resolve(__dirname, '..');
const { JWT } = require(path.join(RAIZ, 'functions/node_modules/google-auth-library'));

const saPath = process.argv[2] || process.env.SA_PATH;
if (!saPath || !fs.existsSync(saPath)) {
  console.error('Uso: node tools/deploy-spark.js "C:\\ruta\\service-account.json"');
  process.exit(1);
}

const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
const projectId = process.env.FIREBASE_PROJECT_ID || sa.project_id;
if (!projectId) {
  console.error('No se pudo obtener el project_id del service account.');
  process.exit(1);
}

if (process.env.CONFIRM_PRODUCTION !== projectId) {
  console.error(`Falta CONFIRM_PRODUCTION=${projectId}. No se publica.`);
  process.exit(1);
}

// En Spark no hay Storage: el respaldo exigido es Firestore + Auth.
const backupDir = process.env.BACKUPS_DIR || '';
const firestoreBackup = process.env.FIRESTORE_BACKUP || path.join(backupDir, 'firestore');
const authBackup = process.env.AUTH_BACKUP || path.join(backupDir, 'auth');
if ((!fs.existsSync(firestoreBackup) || !fs.existsSync(authBackup)) || process.env.CONFIRM_BACKUP_VERIFIED !== '1') {
  console.error('Falta backup verificado. Definí FIRESTORE_BACKUP y AUTH_BACKUP (existentes) y CONFIRM_BACKUP_VERIFIED=1.');
  console.error('Ver docs/RESPALDOS_Y_RESTAURACION.md. No se publica.');
  process.exit(1);
}

function ejecutar(comando, args, opciones = {}) {
  const resultado = spawnSync(comando, args, {
    cwd: RAIZ, shell: true, encoding: 'utf8', env: { ...process.env, ...opciones.env }, maxBuffer: 20 * 1024 * 1024,
  });
  if (resultado.status !== 0) {
    console.error(resultado.stdout || '');
    console.error(resultado.stderr || '');
    throw new Error(`Falló: ${comando} ${args.join(' ')}`);
  }
  return resultado.stdout;
}

async function tokenGoogle() {
  const cliente = new JWT({
    email: sa.client_email, key: sa.private_key,
    scopes: ['https://www.googleapis.com/auth/cloud-platform', 'https://www.googleapis.com/auth/firebase.readonly'],
  });
  const token = await cliente.getAccessToken();
  return token.token || token;
}

async function obtenerConfigWeb(token) {
  if (process.env.WEB_CONFIG) return JSON.parse(process.env.WEB_CONFIG);
  const base = `https://firebase.googleapis.com/v1beta1/projects/${projectId}/webApps`;
  const respuesta = await fetch(base, { headers: { Authorization: `Bearer ${token}` } });
  if (!respuesta.ok) throw new Error(`No se pudieron listar web apps: ${respuesta.status}`);
  const datos = await respuesta.json();
  let app = (datos.webApps || [])[0];
  if (!app) {
    const creada = await fetch(base, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'geriatrico-web' }),
    });
    if (!creada.ok) throw new Error(`No se pudo crear web app: ${creada.status}`);
    app = await creada.json();
  }
  const configResp = await fetch(`${base}/${app.appId}/config`, { headers: { Authorization: `Bearer ${token}` } });
  if (!configResp.ok) throw new Error(`No se pudo leer config web: ${configResp.status}`);
  return configResp.json();
}

function escribirEnvironment(config) {
  const destino = path.join(RAIZ, 'src/environments/environment.production.ts');
  const contenido = `// PRODUCTO FINAL (plan Spark). Generado por tools/deploy-spark.js para ${projectId}. No contiene service account.
export const environment = {
  production: true,
  useEmulators: false,
  firebase: {
    apiKey: ${JSON.stringify(config.apiKey)},
    authDomain: ${JSON.stringify(config.authDomain)},
    projectId: ${JSON.stringify(config.projectId || projectId)},
    storageBucket: ${JSON.stringify(config.storageBucket)},
    messagingSenderId: ${JSON.stringify(config.messagingSenderId)},
    appId: ${JSON.stringify(config.appId)},
  },
};
`;
  fs.writeFileSync(destino, contenido);
  console.log('Environment de producción escrito:', destino);
}

/** `.firebaserc` no se versiona; el script lo crea si falta para validar y desplegar. */
function asegurarFirebaserc() {
  const destino = path.join(RAIZ, '.firebaserc');
  if (fs.existsSync(destino)) return;
  fs.writeFileSync(destino, JSON.stringify({ projects: { default: projectId } }, null, 2) + '\n');
  console.log('.firebaserc creado (no versionado) para', projectId);
}

(async () => {
  console.log('Plan: SPARK (sin Functions, sin Storage). Proyecto:', projectId);
  const token = await tokenGoogle();
  const config = await obtenerConfigWeb(token);
  escribirEnvironment(config);
  asegurarFirebaserc();

  ejecutar('npm', ['test', '--', '--watch=false']);
  ejecutar('npm', ['run', 'build:prod']);
  ejecutar('npm', ['audit', '--audit-level=high']);
  ejecutar('npm', ['--prefix', 'functions', 'run', 'build']);
  ejecutar('npm', ['run', 'check:final']);
  ejecutar('npx', [
    '--yes', 'firebase-tools@14', 'deploy',
    '--only', 'firestore:rules,firestore:indexes,hosting',
    '--project', projectId, '--non-interactive',
  ], { env: { GOOGLE_APPLICATION_CREDENTIALS: saPath } });

  console.log('PUBLICADO (Spark): Hosting + reglas + índices. Functions y Storage NO se desplegaron.');
  console.log('URL: https://' + projectId + '.web.app');
  console.log('Recordatorio: crear el administrador con Admin SDK y rotar la contraseña inicial.');
})().catch((error) => { console.error(error); process.exit(1); });
