#!/usr/bin/env node
/**
 * Verifica el estado REAL de un proyecto Firebase antes de publicar en plan Spark.
 *
 * Usa la sesión que ya tenga la CLI de Firebase (`firebase login`) leyendo el
 * refresh token del configstore local y consultando las APIs oficiales:
 *   - Cloud Billing      -> confirma que NO hay facturación (plan Spark)
 *   - Firebase Management-> estado del proyecto y apps web
 *   - Firestore          -> base de datos creada
 *   - Identity Toolkit   -> proveedor Email/Password habilitado
 *   - Service Usage      -> qué servicios están activos (Storage/Functions no deben estarlo)
 *
 * Uso:
 *   node tools/verificar-spark.js                # usa .firebaserc
 *   node tools/verificar-spark.js <projectId>    # proyecto explícito
 *
 * No imprime tokens ni escribe credenciales. Solo lee.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

// Cliente OAuth público que usa firebase-tools (no es un secreto propio del proyecto).
const CLIENT_ID = '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com';
const CLIENT_SECRET = 'j9iVZfS8kkCEFUPaAeJV0sAi';

const SERVICIOS_RELEVANTES = [
  'firebase.googleapis.com',
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'firebasehosting.googleapis.com',
  'firebasestorage.googleapis.com',
  'storage-component.googleapis.com',
  'cloudfunctions.googleapis.com',
];

function rutaConfigstore() {
  const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(base, 'configstore', 'firebase-tools.json');
}

function proyectoDesdeFirebaserc() {
  const archivo = path.join(process.cwd(), '.firebaserc');
  if (!fs.existsSync(archivo)) return null;
  try {
    const json = JSON.parse(fs.readFileSync(archivo, 'utf8'));
    const proyectos = json.projects || {};
    return proyectos.default || Object.values(proyectos)[0] || null;
  } catch {
    return null;
  }
}

function fallar(mensaje) {
  console.error(`\n[ERROR] ${mensaje}\n`);
  process.exit(1);
}

async function tokenAcceso() {
  const archivo = rutaConfigstore();
  if (!fs.existsSync(archivo)) {
    fallar(`No existe ${archivo}. Ejecutá primero: npx --yes firebase-tools@14 login`);
  }
  let config;
  try {
    config = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  } catch {
    fallar(`No se pudo leer ${archivo}. Volvé a iniciar sesión con firebase login.`);
  }
  // firebase-tools v14 guarda el refresh token en la clave "tokens".
  const refresh = config && config.tokens && config.tokens.refresh_token;
  if (!refresh) {
    fallar('La CLI de Firebase no tiene sesión iniciada. Ejecutá: npx --yes firebase-tools@14 login');
  }

  const respuesta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: refresh,
      grant_type: 'refresh_token',
    }),
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !datos.access_token) {
    fallar(`No se pudo renovar la sesión (HTTP ${respuesta.status}): ${datos.error_description || datos.error || 'sin detalle'}`);
  }
  return { token: datos.access_token, email: (config.user && config.user.email) || '(sin email)' };
}

async function api(url, token) {
  const respuesta = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const texto = await respuesta.text();
  let cuerpo;
  try {
    cuerpo = texto ? JSON.parse(texto) : {};
  } catch {
    cuerpo = { crudo: texto.slice(0, 300) };
  }
  return { ok: respuesta.ok, status: respuesta.status, cuerpo };
}

function fila(estado, etiqueta, detalle) {
  const icono = estado === 'ok' ? 'OK  ' : estado === 'no' ? 'NO  ' : '??  ';
  console.log(`  [${icono}] ${etiqueta.padEnd(34)} ${detalle}`);
}

async function main() {
  const proyecto = (process.argv[2] || proyectoDesdeFirebaserc() || '').trim();
  if (!proyecto) {
    fallar('No hay proyecto indicado ni .firebaserc. Uso: node tools/verificar-spark.js <projectId>');
  }

  const { token, email } = await tokenAcceso();
  console.log(`\nProyecto: ${proyecto}`);
  console.log(`Cuenta CLI: ${email}\n`);

  let hayBlaze = false;
  let todoOk = true;

  // 1) Facturación: la prueba directa de que es Spark.
  const billing = await api(`https://cloudbilling.googleapis.com/v1/projects/${proyecto}/billingInfo`, token);
  if (billing.ok) {
    const activa = Boolean(billing.cuerpo.billingEnabled);
    hayBlaze = activa;
    fila(activa ? 'no' : 'ok', 'Plan Spark (sin facturación)', activa ? 'FACTURACIÓN ACTIVA (Blaze)' : 'sin cuenta de facturación vinculada');
    if (activa) todoOk = false;
  } else {
    fila('?', 'Plan Spark (sin facturación)', `no verificable (HTTP ${billing.status})`);
    todoOk = false;
  }

  // 2) Proyecto Firebase.
  const firebase = await api(`https://firebase.googleapis.com/v1beta1/projects/${proyecto}`, token);
  if (firebase.ok) {
    fila(firebase.cuerpo.state === 'ACTIVE' ? 'ok' : '?', 'Proyecto Firebase', `${firebase.cuerpo.state || 'sin estado'} · ${firebase.cuerpo.displayName || ''}`.trim());
    if (firebase.cuerpo.state !== 'ACTIVE') todoOk = false;
  } else {
    fila('no', 'Proyecto Firebase', `no accesible (HTTP ${firebase.status})`);
    todoOk = false;
  }

  // 3) Apps web.
  const apps = await api(`https://firebase.googleapis.com/v1beta1/projects/${proyecto}/webApps`, token);
  if (apps.ok) {
    const lista = apps.cuerpo.apps || [];
    fila(lista.length > 0 ? 'ok' : 'no', 'App web', lista.length ? `${lista.length}: ${lista.map((a) => a.displayName || a.appId).join(', ')}` : 'no hay app web registrada');
    if (!lista.length) todoOk = false;
  } else {
    fila('?', 'App web', `no verificable (HTTP ${apps.status})`);
  }

  // 4) Firestore.
  const firestore = await api(`https://firestore.googleapis.com/v1/projects/${proyecto}/databases`, token);
  if (firestore.ok) {
    const bases = firestore.cuerpo.databases || [];
    const nombres = bases.map((b) => `${b.name.split('/').pop()} (${b.locationId || 'sin región'})`);
    fila(bases.length ? 'ok' : 'no', 'Cloud Firestore', bases.length ? nombres.join(', ') : 'sin base de datos creada');
    if (!bases.length) todoOk = false;
  } else {
    fila('?', 'Cloud Firestore', `no verificable (HTTP ${firestore.status})`);
  }

  // 5) Authentication (proveedor Email/Password).
  const auth = await api(`https://identitytoolkit.googleapis.com/admin/v2/projects/${proyecto}/config`, token);
  if (auth.ok) {
    const emailConfig = (auth.cuerpo.signIn && auth.cuerpo.signIn.email) || {};
    fila(emailConfig.enabled ? 'ok' : 'no', 'Auth Email/Password', emailConfig.enabled ? 'habilitado' : 'deshabilitado');
    if (!emailConfig.enabled) todoOk = false;
  } else {
    fila('?', 'Auth Email/Password', `no verificable (HTTP ${auth.status})`);
  }

  // 6) Servicios activos (Storage/Functions deben figurar apagados en Spark).
  const servicios = await api(`https://serviceusage.googleapis.com/v1/projects/${proyecto}/services?filter=state:ENABLED&pageSize=200`, token);
  if (servicios.ok) {
    const activos = new Set((servicios.cuerpo.services || []).map((s) => String(s.config && s.config.name).replace(/^.*\//, '')));
    const presentes = SERVICIOS_RELEVANTES.filter((s) => activos.has(s));
    const apagados = SERVICIOS_RELEVANTES.filter((s) => !activos.has(s));
    fila(presentes.length ? 'ok' : '?', 'Servicios activos', presentes.join(', ') || 'ninguno de los relevantes');
    if (apagados.length) console.log(`       Apagados: ${apagados.join(', ')}`);
    for (const noGratis of ['cloudfunctions.googleapis.com', 'firebasestorage.googleapis.com', 'storage-component.googleapis.com']) {
      if (activos.has(noGratis)) {
        console.log(`       Aviso: ${noGratis} está activo. En Spark puede fallar al usar Storage/Functions.`);
      }
    }
  } else {
    fila('?', 'Servicios activos', `no verificable (HTTP ${servicios.status})`);
  }

  console.log('');
  if (hayBlaze) {
    console.log('RESULTADO: el proyecto tiene FACTURACIÓN ACTIVA (Blaze). No se publica nada en estas condiciones.\n');
    process.exit(2);
  }
  if (!todoOk) {
    console.log('RESULTADO: plan Spark confirmado, pero faltan pasos de configuración (ver filas NO/??).\n');
    process.exit(1);
  }
  console.log('RESULTADO: plan Spark confirmado y servicios mínimos configurados.\n');
}

main().catch((error) => fallar(error && error.message ? error.message : String(error)));
