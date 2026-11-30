// Seed SOLO para emuladores locales Firebase. No usa datos reales/clínicos. No producción.
// Requiere Firebase CLI + Java + `firebase emulators:start` (Auth 9099 + Firestore 8080).
// Proyecto demo-*. Crea admin inicial documentado; contraseña no se guarda en Firestore.
const ADMIN = require('../functions/node_modules/firebase-admin');

const PROJECT_ID = 'demo-geriatrico';
const RESIDENCIA_ID = 'residencia-piloto';
const USUARIO_ALIAS = 'Greriatrico.Admin.its';
const EMAIL_INTERNO = `${USUARIO_ALIAS}@geriatrico.test`.toLowerCase();
const PASSWORD_INICIAL = 'Geriatrico2026'; // cambiar inmediatamente; no producción
const NOMBRE = 'Administrador Geriátrico';
const NOMBRE_COMPLETO_ADMIN = 'Administrador Geriátrico IT Solutions';

process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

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
    permisos: [], // [] -> inferido/TODOS; server revalida
    usuario: USUARIO_ALIAS, // usuarios.usuario
  };
  await auth.setCustomUserClaims(user.uid, claims);
  await auth.revokeRefreshTokens(user.uid);

  await db.collection('usuarios').doc(user.uid).set({
    uid: user.uid,
    residenciaId: RESIDENCIA_ID,
    nombre: NOMBRE,
    email: EMAIL_INTERNO,
    usuario: USUARIO_ALIAS,
    rol: 'Administrador',
    activo: true,
    permisos: [],
    updatedBy: 'seed-admin-emulator',
  }, { merge: true });

  await db.collection('residencias').doc(RESIDENCIA_ID).set({
    residenciaId: RESIDENCIA_ID,
    nombre: 'Residencia Piloto',
    nombreSistema: 'Sistema Geriátrico',
    nombreCompletoAdministrador: NOMBRE_COMPLETO_ADMIN,
    contacto: NOMBRE,
  }, { merge: true });

  // password NO se guarda. contraseña NO en Firestore. No auditoría clínica.
  console.log(JSON.stringify({
    ok: true, project: PROJECT_ID, residenciaId: RESIDENCIA_ID, uid: user.uid,
    emailInterno: EMAIL_INTERNO, usuario: USUARIO_ALIAS, rol: 'Administrador', activo: true, permisos: 'TODOS',
    loginUsuario: USUARIO_ALIAS, loginContrasenaInicial: 'Geriatrico2026', cambiarInmediatamente: true,
    nota: 'Solo emulador. No producción. No datos reales/clínicos. password no persistido.',
  }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
