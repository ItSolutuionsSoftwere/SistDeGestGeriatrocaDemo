#!/usr/bin/env node
/**
 * Login de Firebase CLI sin terminal interactiva.
 *
 * Reproduce el flujo OAuth de escritorio de `firebase login`:
 *  1. Levanta un servidor local en localhost:9005 (loopback).
 *  2. Abre la URL de autorización de Google en el navegador predeterminado.
 *  3. Recibe el código en el redirect y lo canjea por tokens.
 *  4. Guarda la sesión con el mismo formato que firebase-tools v14
 *     (configstore: user, tokens, loginScopes).
 *
 * Los scopes son EXACTAMENTE los de firebase-tools/lib/scopes.js.
 * No imprime ni registra tokens.
 *
 * Uso: node tools/firebase-login-local.js
 */
'use strict';

const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

// Cliente OAuth público de firebase-tools (no es un secreto de este proyecto).
const CLIENT_ID = '563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com';
const CLIENT_SECRET = 'j9iVZfS8kkCEFUPaAeJV0sAi';

// Idénticos a firebase-tools/lib/scopes.js
const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/cloudplatformprojects.readonly',
  'https://www.googleapis.com/auth/firebase',
  'https://www.googleapis.com/auth/cloud-platform',
];

const PUERTOS = [9005, 9006, 9007, 9008];
const ESPERA_MS = 10 * 60 * 1000;

function rutaConfigstore() {
  const base = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(base, 'configstore', 'firebase-tools.json');
}

function abrirNavegador(url) {
  try {
    // rundll32 no interpreta & ni comillas: abre el navegador predeterminado.
    execFile('rundll32', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, () => {});
  } catch {
    /* el usuario puede abrir la URL a mano */
  }
}

function escuchar(servidor, puerto) {
  return new Promise((resolver, rechazar) => {
    const alError = (error) => {
      servidor.removeListener('listening', alEscuchar);
      rechazar(error);
    };
    const alEscuchar = () => {
      servidor.removeListener('error', alError);
      resolver();
    };
    servidor.once('error', alError);
    servidor.once('listening', alEscuchar);
    servidor.listen(puerto);
  });
}

async function crearServidor() {
  for (const puerto of PUERTOS) {
    const servidor = http.createServer();
    try {
      await escuchar(servidor, puerto);
      return servidor;
    } catch {
      servidor.close();
    }
  }
  throw new Error(`No hay puerto libre entre ${PUERTOS[0]} y ${PUERTOS[PUERTOS.length - 1]}.`);
}

function esperarCodigo(servidor, estadoEsperado) {
  return new Promise((resolver, rechazar) => {
    const temporizador = setTimeout(() => {
      rechazar(new Error('La autorización no se completó en 10 minutos.'));
    }, ESPERA_MS);

    servidor.on('request', (peticion, respuesta) => {
      const url = new URL(peticion.url || '/', 'http://localhost');
      const codigo = url.searchParams.get('code');
      const estado = url.searchParams.get('state');
      const error = url.searchParams.get('error');

      const responder = (texto, codigoHttp) => {
        respuesta.writeHead(codigoHttp, { 'Content-Type': 'text/html; charset=utf-8' });
        respuesta.end(`<!doctype html><meta charset="utf-8"><title>Firebase</title>
<body style="font-family:system-ui;padding:48px;text-align:center">
<h2>${texto}</h2><p>Ya podés cerrar esta pestaña.</p></body>`);
      };

      if (error) {
        clearTimeout(temporizador);
        responder('Autorización cancelada', 400);
        rechazar(new Error(`Google devolvió: ${error}`));
        return;
      }
      if (!codigo) {
        responder('Esperando autorización…', 200);
        return;
      }
      if (estado !== estadoEsperado) {
        clearTimeout(temporizador);
        responder('Estado inválido', 400);
        rechazar(new Error('El parámetro state no coincide; se descarta por seguridad.'));
        return;
      }
      clearTimeout(temporizador);
      responder('Sesión iniciada correctamente', 200);
      resolver(codigo);
    });
  });
}

async function canjearCodigo(codigo, redirectUri) {
  const respuesta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: codigo,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok || !datos.access_token) {
    throw new Error(`No se pudo canjear el código (HTTP ${respuesta.status}): ${datos.error_description || datos.error || 'sin detalle'}`);
  }
  return datos;
}

function cargaDelIdToken(idToken) {
  if (!idToken) return {};
  try {
    const carga = idToken.split('.')[1];
    const json = Buffer.from(carga.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    return JSON.parse(json);
  } catch {
    return {};
  }
}

function guardarSesion(datos) {
  const archivo = rutaConfigstore();
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  let config = {};
  if (fs.existsSync(archivo)) {
    try {
      config = JSON.parse(fs.readFileSync(archivo, 'utf8'));
    } catch {
      config = {};
    }
  }

  const usuario = cargaDelIdToken(datos.id_token);
  // Mismo formato que recordCredentials() de firebase-tools v14.
  config.user = usuario;
  config.tokens = {
    access_token: datos.access_token,
    refresh_token: datos.refresh_token,
    expires_in: datos.expires_in,
    scope: datos.scope,
    token_type: datos.token_type,
    id_token: datos.id_token,
    expires_at: Date.now() + Number(datos.expires_in || 3600) * 1000,
    scopes: SCOPES,
  };
  config.loginScopes = SCOPES;
  config.usage = config.usage === undefined ? false : config.usage;

  fs.writeFileSync(archivo, JSON.stringify(config, null, 2));
  return usuario.email || '';
}

async function main() {
  const estado = crypto.randomBytes(16).toString('hex');
  const servidor = await crearServidor();
  const puerto = servidor.address().port;
  const redirectUri = `http://localhost:${puerto}`;

  const autorizacion = new URL('https://accounts.google.com/o/oauth2/auth');
  autorizacion.searchParams.set('client_id', CLIENT_ID);
  autorizacion.searchParams.set('scope', SCOPES.join(' '));
  autorizacion.searchParams.set('response_type', 'code');
  autorizacion.searchParams.set('state', estado);
  autorizacion.searchParams.set('redirect_uri', redirectUri);
  autorizacion.searchParams.set('access_type', 'offline');
  autorizacion.searchParams.set('prompt', 'consent');

  const archivoUrl = path.join(os.tmpdir(), 'firebase-login-url.txt');
  fs.writeFileSync(archivoUrl, autorizacion.toString(), 'utf8');

  console.log('Abriendo el navegador para autorizar Firebase CLI…');
  console.log(`Si no se abre, pegá esta URL en Brave:\n${autorizacion.toString()}\n`);
  abrirNavegador(autorizacion.toString());

  const codigo = await esperarCodigo(servidor, estado);
  servidor.close();

  const datos = await canjearCodigo(codigo, redirectUri);
  const email = guardarSesion(datos);
  console.log(`\nSesión guardada para: ${email || '(cuenta sin email en el id_token)'}`);
  console.log('Ya se puede usar firebase-tools sin volver a iniciar sesión.\n');
}

main().catch((error) => {
  console.error(`\n[ERROR] ${error && error.message ? error.message : error}\n`);
  process.exit(1);
});
