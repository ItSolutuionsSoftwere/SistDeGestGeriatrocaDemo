// Despliegue real en Firebase usando un service account.
// No siembra ni sobrescribe datos de Firestore: solo rules, Functions, Hosting y usuarios demo.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const RAIZ = path.resolve(__dirname, '..');
const { JWT } = require(path.join(RAIZ, 'functions/node_modules/google-auth-library'));
const admin = require(path.join(RAIZ, 'functions/node_modules/firebase-admin'));

const saPath = process.argv[2] || process.env.SA_PATH;
if (!saPath || !fs.existsSync(saPath)) {
  console.error('Uso: node tools/deploy-real.js "C:\\ruta\\service-account.json"');
  process.exit(1);
}

const sa = JSON.parse(fs.readFileSync(saPath, 'utf8'));
const projectId = process.env.FIREBASE_PROJECT_ID || sa.project_id;
if (!projectId) {
  console.error('No se pudo obtener el project_id del service account.');
  process.exit(1);
}

function ejecutar(comando, args, opciones = {}) {
  const resultado = spawnSync(comando, args, {
    cwd: RAIZ,
    shell: true,
    encoding: 'utf8',
    env: { ...process.env, ...opciones.env },
    maxBuffer: 20 * 1024 * 1024,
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
    email: sa.client_email,
    key: sa.private_key,
    scopes: [
      'https://www.googleapis.com/auth/cloud-platform',
      'https://www.googleapis.com/auth/firebase.readonly',
    ],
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
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'geriatrico-web' }),
    });
    if (!creada.ok) throw new Error(`No se pudo crear web app: ${creada.status}`);
    app = await creada.json();
  }
  const configResp = await fetch(`${base}/${app.appId}/config`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!configResp.ok) throw new Error(`No se pudo leer config web: ${configResp.status}`);
  return configResp.json();
}

function escribirEnvironment(config) {
  const destino = path.join(RAIZ, 'src/environments/environment.production.ts');
  const contenido = `// Generado por tools/deploy-real.js para el proyecto ${projectId}.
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

async function crearUsuariosDemo() {
  admin.initializeApp({
    credential: admin.credential.cert(sa),
    projectId,
  });
  const auth = admin.auth();
  const usuarios = [
    {
      email: 'demo@geriatrico.test',
      password: 'Demo1234!',
      claims: { residenciaId: 'residencia-demo', rol: 'Administrador', activo: true, permisos: [] },
    },
    {
      email: 'it@geriatrico.test',
      password: 'Demo1234!',
      claims: {
        residenciaId: 'residencia-demo', rol: 'Administrador', activo: true,
        permisos: [], itSolutions: true,
      },
    },
    {
      email: 'desarrollador@geriatrico.test',
      password: 'DemoDev2026!',
      claims: {
        residenciaId: 'residencia-demo', rol: 'Administrador', activo: true,
        permisos: [], itSolutions: true, desarrollador: true,
      },
    },
  ];
  for (const u of usuarios) {
    let usuario;
    try {
      usuario = await auth.getUserByEmail(u.email);
    } catch {
      usuario = await auth.createUser({ email: u.email, password: u.password, displayName: u.email });
    }
    await auth.setCustomUserClaims(usuario.uid, u.claims);
    await auth.revokeRefreshTokens(usuario.uid);
    console.log(`Usuario listo: ${u.email}`);
  }
  console.log('Credencial final: cliente-demo / DemoFinal2026! (si no existe, crearla desde Control interno)');
}

(async () => {
  console.log('Proyecto:', projectId);
  const token = await tokenGoogle();
  const config = await obtenerConfigWeb(token);
  escribirEnvironment(config);

  console.log('Build de producción…');
  ejecutar('npm', ['run', 'build']);

  console.log('Deploy de reglas, Functions y Hosting…');
  ejecutar('npx', [
    '--yes', 'firebase-tools@14', 'deploy',
    '--only', 'firestore:rules,storage,functions,hosting',
    '--project', projectId,
    '--non-interactive',
  ], { env: { GOOGLE_APPLICATION_CREDENTIALS: saPath } });

  await crearUsuariosDemo();
  console.log('LISTO. URL: https://' + projectId + '.web.app');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
