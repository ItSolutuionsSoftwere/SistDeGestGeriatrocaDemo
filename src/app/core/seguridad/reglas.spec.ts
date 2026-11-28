import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const reglas = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
const storage = readFileSync(resolve(process.cwd(), 'storage.rules'), 'utf8');
const funciones = readFileSync(resolve(process.cwd(), 'functions/src/index.ts'), 'utf8');

function bloque(desde: string, hasta: string): string {
  const inicio = reglas.indexOf(desde);
  const fin = reglas.indexOf(hasta, inicio);
  return reglas.slice(inicio, fin);
}

describe('reglas de Firestore: invariantes de aislamiento', () => {
  it('exige residencia anterior y nueva en toda actualización', () => {
    expect(reglas).toContain('function actualizacionPropia()');
    expect(bloque('function actualizacionPropia()', 'function borradoPropio()'))
      .toContain('resource.data.residenciaId');
    expect(reglas).not.toMatch(/allow update(, delete)?: if escrituraPropia\(\)/);
    expect(reglas).not.toMatch(/allow update, delete: if escrituraPropia\(\)/);
  });

  it('impide leer usuarios de otra residencia aunque se conozca el UID', () => {
    expect(bloque('match /usuarios/{uid}', '// Operación diaria'))
      .toContain('resource.data.residenciaId == residenciaDelUsuario()');
  });

  it('no permite reescribir una indicación clínica: solo baja lógica', () => {
    const seccion = bloque('match /indicacionesMedicacion/{id}', '// No se puede marcar una dosis');
    expect(seccion).toContain("'activa', 'updatedBy', 'updatedAt'");
    expect(seccion).toContain('request.resource.data.activa == false');
  });

  it('exige confirmación explícita e indicación activa de la misma residencia', () => {
    const seccion = bloque('match /administracionesMedicacion/{id}', '// Administración económica');
    expect(seccion).toContain('request.resource.data.confirmado == true');
    expect(seccion).toContain('request.resource.data.confirmadoPor == request.auth.uid');
    expect(seccion).toContain('request.resource.data.administradoPorUid == request.auth.uid');
    expect(bloque('function indicacionValidaParaAdministrar()', 'function cargoReferenciadoValido()'))
      .toContain('.data.activa == true');
  });

  it('vincula cada pago a un cargo pendiente de la misma residencia', () => {
    const seccion = bloque('match /cargosYPagos/{id}', '// Auditoría');
    expect(seccion).toContain("resource.data.estado == 'Pendiente'");
    expect(seccion).toContain("request.resource.data.estado in ['Pagado', 'Anulado']");
    expect(seccion).toContain("'estado', 'updatedBy', 'updatedAt'");
  });

  it('exige autor autenticado en cada registro de cuidado', () => {
    const seccion = bloque('match /registrosCuidados/{id}', '// Medicación');
    expect(seccion).toContain('request.resource.data.autorUid == request.auth.uid');
    expect(seccion).toContain('allow update, delete: if false');
  });

  it('valida la habitación del claim también al crear un residente', () => {
    const seccion = bloque('match /residentes/{id}', 'match /contactos/{id}');
    expect(seccion).toContain('habitacionDeMiResidencia(request.resource.data.habitacionId)');
  });

  it('hace de la licencia la autoridad de escritura y reserva su gestión a IT', () => {
    expect(reglas).toContain('licenciaPermiteEscritura()');
    expect(reglas).toContain('request.time < lic.data.demoHasta');
    expect(bloque('match /licencias/{id}', 'match /credencialesLicencia/{usuario}'))
      .toContain('allow create, update: if esPersonalITs()');
    expect(bloque('match /credencialesLicencia/{usuario}', '\n  }\n}'))
      .toContain('allow read, write: if esPersonalITs()');
  });

  it('reserva el registro de horas de desarrollo al personal interno de IT Solutions', () => {
    expect(reglas).toContain('request.auth.token.itSolutions == true');
    const seccion = bloque('match /horasDesarrollo/{id}', 'match /configuracionDesarrollo/{id}');
    expect(seccion).toContain('allow read: if esPersonalITs()');
    expect(seccion).toContain('request.resource.data.autorUid == request.auth.uid');
    expect(seccion).toContain('allow delete: if esPersonalITs()');
    expect(bloque('match /configuracionDesarrollo/{id}', '\n  }\n}')).toContain('allow read, write: if esPersonalITs()');
  });
});

describe('reglas de Storage: invariantes de aislamiento', () => {
  it('solo permite rutas de la residencia del claim y borrados de administrador', () => {
    expect(storage).toContain('request.auth.token.residenciaId == residenciaId');
    expect(storage).toContain("request.auth.token.rol == 'Administrador'");
    expect(storage).toContain('request.resource.size < 5 * 1024 * 1024');
    expect(storage).toContain("request.resource.contentType.matches('image/.*')");
    expect(storage).toContain('request.resource.size > 0');
  });

  it('revoca los tokens y conserva el claim interno al actualizar usuarios', () => {
    expect(funciones).toContain('revokeRefreshTokens(uid)');
    expect(funciones).toContain("itSolutions: destino.customClaims?.['itSolutions'] === true");
    expect(funciones).toContain('scryptSync');
    expect(funciones).toContain('timingSafeEqual');
    expect(funciones).toContain('crearUsuarioIT');
    expect(funciones).toContain('marcarDesarrollador');
  });
});
