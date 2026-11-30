import { onCall, HttpsError, CallableRequest } from 'firebase-functions/v2/https';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';
import { registrarAuditoriaServer } from './auditoria';
import { auditarEscritura } from './auditoria';

if (admin.apps.length === 0) admin.initializeApp();
const db = admin.firestore();

const ROLES = ['Administrador', 'Profesional', 'Cuidador', 'Administrativo', 'Familiar'] as const;
type Rol = (typeof ROLES)[number];

const PERMISOS_VALIDOS = [
  'dashboard.ver',
  'residentes.ver', 'residentes.editar',
  'habitaciones.ver', 'habitaciones.editar',
  'personal.ver', 'personal.editar',
  'cuidados.ver', 'cuidados.editar',
  'planes.ver', 'planes.editar', 'planes.validar',
  'medicamentos.ver', 'medicamentos.editar', 'medicamentos.administrar',
  'administracion.ver', 'administracion.editar',
  'reportes.ver',
  'configuracion.ver', 'configuracion.editar',
  'usuarios.ver', 'usuarios.editar',
  'novedades.ver', 'novedades.editar',
  'agenda.ver', 'agenda.editar',
  'documentos.ver', 'documentos.editar', 'documentos.administrar',
  'incidentes.ver', 'incidentes.editar',
  'portal-familiares.admin',
  'turnos.entregar', 'turnos.recibir',
  'auditoria.ver',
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

function soloPersonalIT(request: CallableRequest): void {
  if (request.auth?.token?.['itSolutions'] !== true) {
    throw new HttpsError('permission-denied', 'Solo IT Solutions puede gestionar licencias.');
  }
}

function claveHash(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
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
  const aliasUsuario = typeof request.data?.['usuario'] === 'string' && request.data['usuario'].trim() !== ''
    ? request.data['usuario'].trim()
    : email.split('@')[0];
  const password = texto(request.data?.['password'], 'Contraseña');
  const rol = rolValido(request.data?.['rol']);
  const permisos = permisosValidos(request.data?.['permisos']);

  if (password.length < 8) {
    throw new HttpsError('invalid-argument', 'La contraseña debe tener al menos 8 caracteres.');
  }

  let usuario: { uid: string };
  try {
    usuario = await admin.auth().createUser({
      email,
      password,
      displayName: nombre,
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'Ya existe un usuario con ese email.');
    }
    throw error;
  }

  try {
    await admin.auth().setCustomUserClaims(usuario.uid, {
      residenciaId: ctx.residenciaId,
      rol,
      activo: true,
      permisos,
      usuario: aliasUsuario,
    });

    await db.collection('usuarios').doc(usuario.uid).set({
      uid: usuario.uid,
      residenciaId: ctx.residenciaId,
      nombre,
      email,
      usuario: aliasUsuario,
      rol,
      activo: true,
      permisos,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: ctx.uid,
    });
  } catch (error) {
    // Rollback: no dejar cuentas de Auth sin claims ni perfil si falla un paso posterior.
    await admin.auth().deleteUser(usuario.uid).catch(() => undefined);
    throw error;
  }

  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'crear_usuario',
    entidad: 'usuarios',
    referencia: usuario.uid,
    registroAfectado: { entidad: 'usuarios', id: usuario.uid, residenciaId: ctx.residenciaId },
    despues: { uid: usuario.uid, residenciaId: ctx.residenciaId, nombre, email, usuario: aliasUsuario, rol, activo: true, permisos },
  });

  return { uid: usuario.uid };
});

/** Cambio de nombre, usuario, email, contraseña, rol, permisos o estado. Impide auto-degradación del admin. */
export const actualizarUsuario = onCall(async (request) => {
  const ctx = contexto(request);
  soloAdministrador(ctx);

  const uid = texto(request.data?.['uid'], 'UID');
  const nombre = texto(request.data?.['nombre'], 'Nombre');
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

  const email = typeof request.data?.['email'] === 'string' && request.data['email'].trim() !== ''
    ? texto(request.data?.['email'], 'Email').toLowerCase()
    : destino.email ?? '';
  const usuarioAlias = typeof request.data?.['usuario'] === 'string' && request.data['usuario'].trim() !== ''
    ? request.data['usuario'].trim()
    : String(destino.customClaims?.['usuario'] ?? destino.email?.split('@')[0] ?? '');
  const password = typeof request.data?.['password'] === 'string' && request.data['password'].trim() !== ''
    ? request.data['password'].trim()
    : undefined;
  if (password !== undefined && password.length < 8) {
    throw new HttpsError('invalid-argument', 'La nueva contraseña debe tener al menos 8 caracteres.');
  }

  const antes = {
    nombre: destino.displayName ?? null,
    email: destino.email ?? null,
    usuario: destino.customClaims?.['usuario'] ?? destino.email?.split('@')[0] ?? null,
    rol: destino.customClaims?.['rol'] ?? null,
    activo: destino.customClaims?.['activo'] ?? null,
    permisos: destino.customClaims?.['permisos'] ?? [],
  };

  // Primero los datos de Auth (email/contraseña): si el email ya existe, falla acá y no
  // se tocan los claims. Así no queda un rol nuevo con un email que no se pudo aplicar.
  try {
    await admin.auth().updateUser(uid, {
      displayName: nombre, email, ...(password ? { password } : {}),
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'Ya existe un usuario con ese email.');
    }
    throw error;
  }

  await admin.auth().setCustomUserClaims(uid, {
    residenciaId: ctx.residenciaId,
    rol,
    activo,
    permisos,
    usuario: usuarioAlias,
    // El claim interno no puede otorgarse desde la UI, pero sí debe conservarse.
    itSolutions: destino.customClaims?.['itSolutions'] === true,
    desarrollador: destino.customClaims?.['desarrollador'] === true,
  });

  // Los tokens ya emitidos siguen vigentes hasta que se revocan: un baja de rol/estado
  // debe surtir efecto inmediato también en las reglas de Firestore.
  await admin.auth().revokeRefreshTokens(uid);

  await db.collection('usuarios').doc(uid).set({
    nombre,
    email,
    usuario: usuarioAlias,
    rol,
    activo,
    permisos,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: ctx.uid,
  }, { merge: true });

  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'cambio_permisos',
    entidad: 'usuarios',
    referencia: uid,
    registroAfectado: { entidad: 'usuarios', id: uid, residenciaId: ctx.residenciaId },
    antes,
    despues: { nombre, email, usuario: usuarioAlias, rol, activo, permisos, passwordChanged: password !== undefined },
  });

  return { uid };
});

/** Administrador elimina un usuario server-side. No se borra auditoría ni se elimina la propia sesión. */
export const eliminarUsuario = onCall(async (request) => {
  const ctx = contexto(request);
  soloAdministrador(ctx);
  const uid = texto(request.data?.['uid'], 'UID');
  if (uid === ctx.uid) throw new HttpsError('failed-precondition', 'No podés eliminar tu propio usuario administrador.');
  const destino = await admin.auth().getUser(uid);
  const residenciaDestino = destino.customClaims?.['residenciaId'];
  if (residenciaDestino !== ctx.residenciaId) throw new HttpsError('permission-denied', 'El usuario no pertenece a tu residencia.');
  await admin.auth().revokeRefreshTokens(uid);
  await admin.auth().deleteUser(uid);
  await db.collection('usuarios').doc(uid).delete();
  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'eliminar_usuario',
    entidad: 'usuarios',
    referencia: uid,
    registroAfectado: { entidad: 'usuarios', id: uid, residenciaId: ctx.residenciaId },
    antes: {
      nombre: destino.displayName ?? null, email: destino.email ?? null,
      usuario: destino.customClaims?.['usuario'] ?? destino.email?.split('@')[0] ?? null,
      rol: destino.customClaims?.['rol'] ?? null, activo: destino.customClaims?.['activo'] ?? null,
      permisos: destino.customClaims?.['permisos'] ?? [],
    },
  });
  return { uid };
});

/** Crea una credencial de activación; el password nunca se guarda en claro. */
export const crearCredencialLicencia = onCall(async (request) => {
  soloPersonalIT(request);
  const usuario = texto(request.data?.['usuario'], 'Usuario').toLowerCase();
  const password = texto(request.data?.['password'], 'Contraseña');
  if (password.length < 8) {
    throw new HttpsError('invalid-argument', 'La contraseña debe tener al menos 8 caracteres.');
  }

  const salt = randomBytes(16).toString('hex');
  const residenciaId = typeof request.data?.['residenciaId'] === 'string'
    ? request.data['residenciaId'].trim()
    : '';

  await db.collection('credencialesLicencia').doc(usuario).set({
    usuario,
    salt,
    hash: claveHash(password, salt),
    residenciaId,
    activa: true,
    creadaPor: request.auth!.uid,
    creadaEn: FieldValue.serverTimestamp(),
  });

  return { usuario };
});

/** Activa la versión final con la credencial entregada al cliente, conservando sus datos. */
export const activarLicencia = onCall(async (request) => {
  const ctx = contexto(request);
  soloAdministrador(ctx);
  const usuario = texto(request.data?.['usuario'], 'Usuario').toLowerCase();
  const password = texto(request.data?.['password'], 'Contraseña');

  const referencia = db.collection('credencialesLicencia').doc(usuario);
  const snap = await referencia.get();
  if (!snap.exists || snap.data()?.['activa'] !== true) {
    throw new HttpsError('not-found', 'La credencial de activación no es válida o ya fue usada.');
  }

  const datos = snap.data()!;
  const permitida = String(datos['residenciaId'] ?? '');
  if (permitida && permitida !== ctx.residenciaId) {
    throw new HttpsError('permission-denied', 'La credencial no corresponde a esta residencia.');
  }

  const calculado = Buffer.from(claveHash(password, String(datos['salt'])), 'hex');
  const guardado = Buffer.from(String(datos['hash']), 'hex');
  if (calculado.length !== guardado.length || !timingSafeEqual(calculado, guardado)) {
    throw new HttpsError('permission-denied', 'Usuario o contraseña de activación incorrectos.');
  }

  const licencia = db.collection('licencias').doc(ctx.residenciaId);
  await db.runTransaction(async (tx) => {
    const actual = await tx.get(referencia);
    if (!actual.exists || actual.data()?.['activa'] !== true) {
      throw new HttpsError('failed-precondition', 'La credencial ya fue usada.');
    }
    tx.set(licencia, {
      residenciaId: ctx.residenciaId,
      modalidad: 'final',
      activadaEn: FieldValue.serverTimestamp(),
      activadaPor: ctx.uid,
      credencialUsuario: usuario,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    tx.update(referencia, {
      activa: false,
      usadaPor: ctx.uid,
      usadaEn: FieldValue.serverTimestamp(),
    });
  });

  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'activar_licencia_final',
    entidad: 'licencias',
    referencia: ctx.residenciaId,
    registroAfectado: { entidad: 'licencias', id: ctx.residenciaId, residenciaId: ctx.residenciaId },
  });

  return { modalidad: 'final' };
});

/** Alta de usuario IT propio: solo lo puede hacer alguien que ya es IT Solutions. */
export const crearUsuarioIT = onCall(async (request) => {
  const ctx = contexto(request);
  soloPersonalIT(request);

  const nombre = texto(request.data?.['nombre'], 'Nombre');
  const email = texto(request.data?.['email'], 'Email').toLowerCase();
  const password = texto(request.data?.['password'], 'Contraseña');
  if (password.length < 8) {
    throw new HttpsError('invalid-argument', 'La contraseña debe tener al menos 8 caracteres.');
  }

  let usuario;
  try {
    usuario = await admin.auth().createUser({ email, password, displayName: nombre });
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/email-already-exists') {
      throw new HttpsError('already-exists', 'Ya existe un usuario con ese email.');
    }
    throw error;
  }

  await admin.auth().setCustomUserClaims(usuario.uid, {
    residenciaId: ctx.residenciaId,
    rol: 'Administrador',
    activo: true,
    permisos: [],
    itSolutions: true,
  });

  await db.collection('usuarios').doc(usuario.uid).set({
    uid: usuario.uid,
    residenciaId: ctx.residenciaId,
    nombre,
    email,
    rol: 'Administrador',
    activo: true,
    permisos: [],
    createdAt: FieldValue.serverTimestamp(),
    createdBy: ctx.uid,
  });

  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'crear_usuario_it',
    entidad: 'usuarios',
    referencia: usuario.uid,
    registroAfectado: { entidad: 'usuarios', id: usuario.uid, residenciaId: ctx.residenciaId },
  });

  return { uid: usuario.uid, email };
});

/** El desarrollador actual designa a otro usuario como único desarrollador. */
export const marcarDesarrollador = onCall(async (request) => {
  const ctx = contexto(request);
  if (request.auth?.token?.['desarrollador'] !== true) {
    throw new HttpsError('permission-denied', 'Solo el desarrollador actual puede designar otro.');
  }
  const email = texto(request.data?.['email'], 'Email').toLowerCase();
  let destino: admin.auth.UserRecord;
  try {
    destino = await admin.auth().getUserByEmail(email);
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/user-not-found') {
      throw new HttpsError('not-found', 'No existe un usuario con ese email.');
    }
    throw error;
  }
  const claimsAnteriores = destino.customClaims ?? {};
  await admin.auth().setCustomUserClaims(destino.uid, {
    ...claimsAnteriores,
    residenciaId: ctx.residenciaId,
    itSolutions: true,
    desarrollador: true,
    activo: true,
  });
  await admin.auth().revokeRefreshTokens(destino.uid);
  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: String(request.auth?.token?.['name'] ?? ctx.uid),
    usuarioEmail: String(request.auth?.token?.['email'] ?? ''),
    accion: 'marcar_desarrollador',
    entidad: 'usuarios',
    referencia: destino.uid,
    registroAfectado: { entidad: 'usuarios', id: destino.uid, residenciaId: ctx.residenciaId },
    antes: claimsAnteriores,
    despues: { itSolutions: true, desarrollador: true, activo: true },
  });
  return { uid: destino.uid, email };
});

export { registrarAuditoria } from './auditoria';
export { registrarAccesoDocumento } from './auditoria';

// Triggers de Firestore: trazabilidad server-side. `auditoria` es write:false para clientes.
export const auditarResidentes = auditarEscritura('residentes', 'residente');
export const auditarHabitaciones = auditarEscritura('habitaciones', 'habitacion');
export const auditarCamas = auditarEscritura('camas', 'cama');
export const auditarIndicacionesMedicacion = auditarEscritura('indicacionesMedicacion', 'indicacion_medicacion');
export const auditarAdministracionesMedicacion = auditarEscritura('administracionesMedicacion', 'medicacion_administrada');
export const auditarCuidados = auditarEscritura('registrosCuidados', 'cuidado');
export const auditarPlanesAtencion = auditarEscritura('planesAtencion', 'plan_atencion');
export const auditarIncidentes = auditarEscritura('incidentes', 'incidente');
export const auditarCargosYPagos = auditarEscritura('cargosYPagos', 'movimiento_administrativo');
export const auditarDocumentosLegajo = auditarEscritura('documentosLegajo', 'documento');
