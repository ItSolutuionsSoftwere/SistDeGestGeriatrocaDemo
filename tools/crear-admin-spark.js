// Crea/actualiza el administrador inicial en el PROYECTO REAL (geriatrico-sistgest) con plan Spark.
// Requiere service account (Admin SDK) del proyecto. NO usa emuladores.
// Password inicial: Geriatrico2026 (debe cambiarse en el primer ingreso).
const fs = require('fs');
const os = require('os');
const path = require('path');

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'geriatrico-sistgest';
const SA_PATH = process.argv[2];
if (!SA_PATH || !fs.existsSync(SA_PATH)) {
  console.error('Uso: node tools/crear-admin-spark.js "C:\\ruta\\service-account.json"');
  process.exit(1);
}

process.env.GOOGLE_APPLICATION_CREDENTIALS = SA_PATH;
const ADMIN = require('../functions/node_modules/firebase-admin');

const RESIDENCIA_ID = process.env.RESIDENCIA_ID || 'residencia-piloto';
const USUARIO_ALIAS = process.env.USUARIO_ALIAS || 'Greriatrico.Admin.its';
const EMAIL_INTERNO = `${USUARIO_ALIAS}@geriatrico.test`.toLowerCase();
const PASSWORD_INICIAL = process.env.PASSWORD_INICIAL || 'Geriatrico2026';
const NOMBRE = 'Administrador Geriátrico';
const NOMBRE_COMPLETO_ADMIN = 'Administrador Geriátrico IT Solutions';

ADMIN.initializeApp({ projectId: PROJECT_ID });
const auth = ADMIN.auth();
const db = ADMIN.firestore();

(async () => {
  let user;
  try {
    user = await auth.getUserByEmail(EMAIL_INTERNO);
    user = await auth.updateUser(user.uid, {
      email: EMAIL_INTERNO, password: PASSWORD_INICIAL, displayName: NOMBRE, emailVerified: true, disabled: false,
    });
  } catch {
    user = await auth.createUser({
      email: EMAIL_INTERNO, password: PASSWORD_INICIAL, displayName: NOMBRE, emailVerified: true, disabled: false,
    });
  }

  const claims = {
    residenciaId: RESIDENCIA_ID,
    rol: 'Administrador',
    activo: true,
    permisos: [], // [] -> inferido/TODOS
    usuario: USUARIO_ALIAS, // usuarios.usuario
    itSolutions: true,
    desarrollador: true,
  };
  await auth.setCustomUserClaims(user.uid, claims);
  await auth.revokeRefreshTokens(user.uid);

  const uid = user.uid;
  await db.collection('usuarios').doc(uid).set({
    uid, residenciaId: RESIDENCIA_ID, nombre: NOMBRE, email: EMAIL_INTERNO, usuario: USUARIO_ALIAS,
    rol: 'Administrador', activo: true, permisos: [], itSolutions: true, desarrollador: true,
    updatedBy: 'crear-admin-spark',
  }, { merge: true });

  await db.collection('residencias').doc(RESIDENCIA_ID).set({
    residenciaId: RESIDENCIA_ID, nombre: 'Residencia Piloto', nombreSistema: 'Sistema Geriátrico',
    nombreCompletoAdministrador: NOMBRE_COMPLETO_ADMIN, contacto: NOMBRE,
  }, { merge: true });

  console.log(JSON.stringify({
    ok: true, project: PROJECT_ID, residenciaId: RESIDENCIA_ID, uid,
    emailInterno: EMAIL_INTERNO, usuario: USUARIO_ALIAS, rol: 'Administrador', activo: true, permisos: 'TODOS',
    loginUsuario: USUARIO_ALIAS, loginContrasenaInicial: PASSWORD_INICIAL, cambiarInmediatamente: true,
    nota: 'Script de arranque para proyecto nuevo (Spark). Cambiar password en primer ingreso.',
  }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
