import { Rol, ROLES, UsuarioSesion } from '../models/usuario.model';
import { Permiso, permisosPorRol, TODOS } from '../permissions/permisos';

/**
 * La sesión se construye solo a partir de claims del token. Nunca se aceptan
 * residencia, rol o permisos leídos de almacenamiento local ni de un formulario.
 */
export function sesionDesdeClaims(datos: {
  uid: string;
  email: string;
  nombre: string;
  usuario?: string;
  claims: Record<string, unknown>;
}): UsuarioSesion {
  const activo = datos.claims['activo'] === true;
  const residenciaId = datos.claims['residenciaId'];
  const rolClaim = datos.claims['rol'];

  if (
    !activo ||
    typeof residenciaId !== 'string' ||
    residenciaId.trim() === '' ||
    typeof rolClaim !== 'string' ||
    !ROLES.includes(rolClaim as Rol)
  ) {
    throw new Error('Sesión sin residencia/rol válidos. Contacte al administrador.');
  }

  const rol = rolClaim as Rol;
  const esPersonalITs = datos.claims['itSolutions'] === true;
  const esDesarrollador = datos.claims['desarrollador'] === true;
  const permisosClaim = datos.claims['permisos'];
  // `permisos` es opcional. `[]` no revoca todo: si no hay lista explícita no vacía, se infiere del rol.
  // `Familiar` no tiene permisos inferidos; sus accesos vienen solo del portal familiar.
  const permisos = !Array.isArray(permisosClaim) || permisosClaim.length === 0
    ? permisosPorRol(rol)
    : permisosClaim.filter((p): p is Permiso => typeof p === 'string' && TODOS.includes(p as Permiso));

  return {
    uid: datos.uid,
    nombre: datos.nombre,
    email: datos.email,
    usuario: datos.usuario || datos.claims['usuario'] as string || datos.email,
    residenciaId,
    rol,
    permisos,
    itSolutions: esPersonalITs,
    desarrollador: esDesarrollador,
  };
}
