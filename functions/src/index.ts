import { onCall, HttpsError, CallableRequest } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

const ROLES = ['Administrador', 'Profesional', 'Cuidador', 'Administrativo'] as const;
type Rol = (typeof ROLES)[number];

const PERMISOS_VALIDOS = [
  'dashboard.ver',
  'residentes.ver', 'residentes.editar',
  'habitaciones.ver', 'habitaciones.editar',
  'personal.ver', 'personal.editar',
  'cuidados.ver', 'cuidados.editar',
  'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
  'administracion.ver', 'administracion.editar',
  'reportes.ver',
  'configuracion.ver', 'configuracion.editar',
  'usuarios.ver', 'usuarios.editar',
] as const;

interface Contexto {
  uid: string;
  residenciaId: string;
  rol: string;
}

function contexto(request: CallableRequest): Contexto {
  const token = request.auth?.token;
  if (!token || token['activo'] !== true || !token['residenciaId']) {
    throw new HttpsError('unauthenticated', 'Sesión no válida o sin residencia asignada.');
  }
  return {
    uid: request.auth!.uid,
    residenciaId: String(token['residenciaId']),
    rol: String(token['rol'] ?? ''),
  };
}

function soloAdministrador(ctx: Contexto): void {
  if (ctx.rol !== 'Administrador') {
    throw new HttpsError('permission-denied', 'Solo un administrador puede gestionar usuarios.');
  }
}

function texto(valor: unknown, nombre: string): string {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new HttpsError('invalid-argument', `${nombre} es requerido.`);
  }
  return valor.trim();
}

function rolValido(valor: unknown): Rol {
  if (typeof valor !== 'string' || !ROLES.includes(valor as Rol)) {
    throw new HttpsError('invalid-argument', 'Rol no válido.');
  }
  return valor as Rol;
}

function permisosValidos(valor: unknown): string[] {
  if (valor === undefined) return [];
  if (!Array.isArray(valor)) {
    throw new HttpsError('invalid-argument', 'Permisos no válidos.');
  }
  const lista = valor as unknown[];
  if (lista.some((p) => typeof p !== 'string' || !PERMISOS_VALIDOS.includes(p as never))) {
    throw new HttpsError('invalid-argument', 'Permisos no válidos.');
  }
  return lista as string[];
}

/** Alta de usuario: la residencia SIEMPRE se toma del claim del administrador que llama. */
export const crearUsuario = onCall(async (request) => {
  const ctx = contexto(request);
  soloAdministrador(ctx);

  const nombre = texto(request.data?.['nombre'], 'Nombre');
  const email = texto(request.data?.['email'], 'Email').toLowerCase();
  const password = texto(request.data?.['password'], 'Contraseña');
  const rol = rolValido(request.data?.['rol']);
  const permisos = permisosValidos(request.data?.['permisos']);

  if (password.length < 8) {
    throw new HttpsError('invalid-argument', 'La contraseña debe tener al menos 8 caracteres.');
  }

  const usuario = await admin.auth().createUser({
    email,
    password,
    displayName: nombre,
  });

  await admin.auth().setCustomUserClaims(usuario.uid, {
    residenciaId: ctx.residenciaId,
    rol,
    activo: true,
    permisos,
  });

  await db.collection('usuarios').doc(usuario.uid).set({
    uid: usuario.uid,
    residenciaId: ctx.residenciaId,
    nombre,
    email,
    rol,
    activo: true,
    permisos,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    createdBy: ctx.uid,
  });

  await db.collection('auditoria').add({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    accion: 'crear_usuario',
    entidad: 'usuarios',
    referencia: usuario.uid,
    fecha: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { uid: usuario.uid };
});

/** Cambio de rol, permisos o estado. Impide que el administrador se desactive a sí mismo. */
export const actualizarUsuario = onCall(async (request) => {
  const ctx = contexto(request);
  soloAdministrador(ctx);

  const uid = texto(request.data?.['uid'], 'UID');
  const rol = rolValido(request.data?.['rol']);
  const activo = request.data?.['activo'] === true;
  const permisos = permisosValidos(request.data?.['permisos']);

  if (uid === ctx.uid && !activo) {
    throw new HttpsError('failed-precondition', 'No podés desactivar tu propio usuario.');
  }
  if (uid === ctx.uid && rol !== 'Administrador') {
    throw new HttpsError('failed-precondition', 'No podés quitarte el rol de administrador.');
  }

  const destino = await admin.auth().getUser(uid);
  const residenciaDestino = destino.customClaims?.['residenciaId'];
  if (residenciaDestino !== ctx.residenciaId) {
    throw new HttpsError('permission-denied', 'El usuario no pertenece a tu residencia.');
  }

  await admin.auth().setCustomUserClaims(uid, {
    residenciaId: ctx.residenciaId,
    rol,
    activo,
    permisos,
    // El claim interno no puede otorgarse desde la UI, pero sí debe conservarse.
    itSolutions: destino.customClaims?.['itSolutions'] === true,
  });

  // Los tokens ya emitidos siguen vigentes hasta que se revocan: un baja de rol/estado
  // debe surtir efecto inmediato también en las reglas de Firestore.
  await admin.auth().revokeRefreshTokens(uid);

  await db.collection('usuarios').doc(uid).set({
    rol,
    activo,
    permisos,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    updatedBy: ctx.uid,
  }, { merge: true });

  await db.collection('auditoria').add({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    accion: activo ? 'actualizar_usuario' : 'desactivar_usuario',
    entidad: 'usuarios',
    referencia: uid,
    fecha: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { uid };
});
