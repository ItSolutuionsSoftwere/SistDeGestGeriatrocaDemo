import { onCall, HttpsError, CallableRequest } from 'firebase-functions/v2/https';
import { onDocumentWrittenWithAuthContext } from 'firebase-functions/v2/firestore';
import * as admin from 'firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

if (admin.apps.length === 0) admin.initializeApp();
const db = admin.firestore();

const CLAVES_SENSIBLES = /(password|contrase|salt|hash|token|secret|apiKey|credencial|privateKey)/i;

export interface EventoAuditoria {
  residenciaId: string;
  usuario: string;
  usuarioNombre: string;
  usuarioEmail: string;
  accion: string;
  entidad: string;
  referencia: string;
  registroAfectado?: { entidad: string; id: string; residenciaId?: string };
  antes?: unknown;
  despues?: unknown;
  camposModificados?: string[];
  detalle?: string;
  origen?: string;
}

function contextoAuditoria(request: CallableRequest): { uid: string; residenciaId: string; nombre: string; email: string } {
  const token = request.auth?.token;
  if (!token || token['activo'] !== true || !token['residenciaId']) {
    throw new HttpsError('unauthenticated', 'Sesión no válida.');
  }
  return {
    uid: request.auth!.uid,
    residenciaId: String(token['residenciaId']),
    nombre: String(token['name'] ?? token['email'] ?? ''),
    email: String(token['email'] ?? ''),
  };
}

export function limpiar(valor: unknown): unknown {
  if (valor === null || typeof valor !== 'object') return valor;
  if (typeof (valor as { toDate?: () => Date }).toDate === 'function') {
    return (valor as { toDate: () => Date }).toDate().toISOString();
  }
  if (Array.isArray(valor)) return valor.map(limpiar);
  const salida: Record<string, unknown> = {};
  for (const [clave, v] of Object.entries(valor as Record<string, unknown>)) {
    if (CLAVES_SENSIBLES.test(clave)) continue;
    salida[clave] = limpiar(v);
  }
  return salida;
}

async function nombreUsuario(uid: string, preferido = ''): Promise<{ nombre: string; email: string }> {
  if (preferido) return { nombre: preferido, email: '' };
  try {
    const doc = await db.collection('usuarios').doc(uid).get();
    const d = doc.data() ?? {};
    return { nombre: String(d['nombre'] ?? d['email'] ?? uid), email: String(d['email'] ?? '') };
  } catch {
    try {
      const u = await admin.auth().getUser(uid);
      return { nombre: u.displayName ?? u.email ?? uid, email: u.email ?? '' };
    } catch {
      return { nombre: uid, email: '' };
    }
  }
}

export async function registrarAuditoriaServer(evento: EventoAuditoria): Promise<void> {
  const payload: Record<string, unknown> = {
    ...evento,
    fecha: FieldValue.serverTimestamp(),
    hora: new Date().toISOString(),
  };
  if (evento.antes === undefined) delete payload['antes'];
  else payload['antes'] = limpiar(evento.antes);
  if (evento.despues === undefined) delete payload['despues'];
  else payload['despues'] = limpiar(evento.despues);
  await db.collection('auditoria').add(payload);
}

/** Callable seguro para eventos de sesión. No acepta `usuario` del cliente ni acciones arbitrarias. */
export const registrarAuditoria = onCall(async (request) => {
  const ctx = contextoAuditoria(request);
  const accion = String(request.data?.['accion'] ?? '');
  if (accion !== 'inicio_sesion' && accion !== 'cierre_sesion') {
    throw new HttpsError('invalid-argument', 'Acción de auditoría no permitida.');
  }
  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: ctx.nombre,
    usuarioEmail: ctx.email,
    accion,
    entidad: 'auth',
    referencia: ctx.uid,
    registroAfectado: { entidad: 'auth', id: ctx.uid, residenciaId: ctx.residenciaId },
    origen: 'auth',
  });
  return { ok: true };
});

export const registrarAccesoDocumento = onCall(async (request) => {
  const ctx = contextoAuditoria(request);
  const id = String(request.data?.['id'] ?? '').trim();
  if (!id) throw new HttpsError('invalid-argument', 'ID de documento requerido.');
  if (String(request.auth?.token?.['rol'] ?? '') === 'Familiar') {
    throw new HttpsError('permission-denied', 'El acceso familiar no lee documentos clínicos ni privados.');
  }
  const snap = await db.collection('documentosLegajo').doc(id).get();
  if (!snap.exists) throw new HttpsError('not-found', 'Documento no encontrado.');
  const d = snap.data() ?? {};
  if (d['residenciaId'] !== ctx.residenciaId) throw new HttpsError('permission-denied', 'Documento de otra residencia.');
  if (d['nivelAcceso'] === 'Confidencial'
      && !['Administrador', 'Profesional', 'Administrativo'].includes(String(request.auth?.token?.['rol'] ?? ''))) {
    throw new HttpsError('permission-denied', 'Documento confidencial.');
  }
  await registrarAuditoriaServer({
    residenciaId: ctx.residenciaId,
    usuario: ctx.uid,
    usuarioNombre: ctx.nombre,
    usuarioEmail: ctx.email,
    accion: 'documento.accedido',
    entidad: 'documentosLegajo',
    referencia: id,
    registroAfectado: { entidad: 'documentosLegajo', id, residenciaId: ctx.residenciaId },
  });
  return { ok: true };
});

export function auditarEscritura(entidad: string, accionBase: string) {
  return onDocumentWrittenWithAuthContext(`${entidad}/{id}`, async (event) => {
    const antes = event.data?.before?.exists ? event.data.before.data() : undefined;
    const despues = event.data?.after?.exists ? event.data.after.data() : undefined;
    if (!antes && !despues) return;
    if (antes && despues && JSON.stringify(antes) === JSON.stringify(despues)) return;

    const referencia = event.params['id'] ?? '';
    const residenciaId = String(
      (despues?.['residenciaId'] ?? antes?.['residenciaId'] ?? ''));
    if (!residenciaId) return;

    const accion = !antes && despues ? `${accionBase}.create`
      : antes && !despues ? `${accionBase}.delete`
      : `${accionBase}.update`;

    const camposModificados = antes && despues
      ? [...new Set([...Object.keys(antes), ...Object.keys(despues)])].filter((k) =>
          JSON.stringify(antes[k]) !== JSON.stringify(despues[k]))
      : [];

    const uid = event.authId
      || String(despues?.['updatedBy'] ?? despues?.['autorUid'] ?? despues?.['modificadoPorUid'] ?? despues?.['creadoPorUid']
        ?? antes?.['updatedBy'] ?? antes?.['autorUid'] ?? antes?.['modificadoPorUid'] ?? antes?.['creadoPorUid'] ?? 'system');
    const quien = await nombreUsuario(uid);

    await registrarAuditoriaServer({
      residenciaId,
      usuario: uid,
      usuarioNombre: quien.nombre,
      usuarioEmail: quien.email,
      accion,
      entidad,
      referencia,
      registroAfectado: { entidad, id: referencia, residenciaId },
      antes,
      despues,
      camposModificados,
      origen: event.authType,
    });
  });
}
