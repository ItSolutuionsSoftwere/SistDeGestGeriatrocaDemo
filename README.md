# IT Solutions Software — Gestión Integral para Residencias Geriátricas

Proyecto **nuevo e independiente** del sistema de órdenes de trabajo. De aquel solo se reutilizó el login sin imagen de fondo (UI y estilos); la autenticación, los modelos y las reglas son propias.

## Stack

- Angular 22 (standalone components, rutas lazy-loaded)
- Firebase JS SDK 13 (Authentication, Firestore, Storage) — sin AngularFire para evitar acoplamiento de versiones
- TypeScript 6.0, Node 24.17, npm 11.13
- CSS propio (sin CoreUI)

## Estado actual — MVP completo (módulos 1 a 8) + auditoría de seguridad (PROMPT 4)

- Login copiado y adaptado a Firebase Authentication
- Guard de sesión y guard por permiso, layout responsive con sidebar/header y logout
- Dashboard inicial y pantalla de configuración institucional persistida en `residencias/{residenciaId}`
- Modelo de roles/permisos y servicio de sesión basado en **custom claims**
- Alta, edición, activación y desactivación de usuarios desde la UI (listado, búsqueda, validaciones, estados y confirmación)
- Residentes: alta, edición, estados, ingreso/egreso, búsqueda, filtro por estado y ficha general
- Contactos responsables: alta, edición y borrado dentro de la ficha del residente
- Habitaciones: alta, edición, capacidad, estado, búsqueda/filtro y detalle con camas
- Camas: alta, cambio de estado y asignación/liberación de residentes con `writeBatch` (operación atómica)
- Personal: alta, edición, roles internos, estado, búsqueda/filtro y ficha individual
- Turnos: registro por agente con fecha, tipo y horario; solo administración los gestiona
- Licencias: solicitud desde la ficha, aprobación/rechazo restringida al administrador por reglas de Firestore
- Cuidados: registro diario por residente con tipo, turno, observaciones, evolución, autor y fecha; inmutable (sin edición ni borrado)
- Medicamentos: indicaciones firmadas por profesional (sin cálculos automáticos) y administraciones que requieren confirmación explícita; se registran indicador y confirmante
- Administración: cargos, pagos vinculados al cargo (operación atómica), anulación, saldo pendiente y recibo simple imprimible
- Dashboard: métricas reales respetando permisos (residentes activos, ocupación, saldo pendiente, cuidados e indicaciones)
- Informes: listados básicos de residentes, ocupación, cargos, pagos, cuidados y administraciones con exportación CSV
- Cloud Functions `crearUsuario` y `actualizarUsuario`: la residencia siempre se toma del claim del administrador, nunca del cliente
- Componentes compartidos: `state-view`, `confirm-dialog` y `search-field`
- Reglas de Firestore y Storage con aislamiento por `residenciaId`
- Sin datos ficticios ni publicación

## Configuración inicial ( requerida antes de `ng serve` )

1. Crear un proyecto Firebase **separado de producción** para desarrollo/pruebas.
2. Habilitar Authentication → proveedor **Correo electrónico/contraseña**.
3. Crear Firestore Database y Storage.
4. Reemplazar los valores `REEMPLAZAR_*` en `src/environments/environment.ts` por la configuración del proyecto Firebase.
5. Aplicar las reglas (con firebase-tools): `firebase deploy --only firestore:rules,storage`.
6. Crear los usuarios con Admin SDK asignando los claims `residenciaId`, `rol`, `permisos` y `activo: true`:

```js
await admin.auth().setCustomUserClaims(uid, {
  residenciaId: 'residencia-piloto',
  rol: 'Administrador',
  activo: true,
  permisos: [] // opcional; si falta se infiere del rol
});
```

7. Crear el documento `usuarios/{uid}` con `{ nombre, residenciaId, rol, activo: true }`.
8. Desplegar las Cloud Functions: `cd functions && npm install && npm run deploy`.

> Las reglas de Firestore leen los claims, no el `localStorage`. Un cambio de rol requiere refrescar el token del usuario.

## Comandos

```bash
npm install
npm start        # desarrollo
npm run build    # build de producción
npm test         # pruebas unitarias
```

## Estructura

```
src/app/
  core/
    auth/          login, AuthService, guard
    models/        tipos de datos
    permissions/   roles y permisos
    services/      configuración de residencia
  features/
    dashboard/
    configuracion/
  layout/          sidebar + header
  firebase.ts      inicialización de Firebase
  app.routes.ts
```

## Auditoría y pruebas

Ver `docs/AUDITORIA_SEGURIDAD.md` para la matriz **prueba / resultado / evidencia / error / corrección**, los riesgos pendientes y el procedimiento de separación entre dos residencias ficticias.

- `npm test -- --watch=false`: 54 pruebas automatizadas
- `npm run build`: compilación de producción sin errores
- `npm audit --audit-level=high`: 0 vulnerabilidades

## Pendiente (PROMPT 5 y entorno)

- Configuración real de Firebase de desarrollo/pruebas (los valores `REEMPLAZAR_*` siguen activos)
- Validación de reglas en emulador y prueba runtime con dos residencias ficticias
- Índices, backups/restauración, manual breve y checklist de publicación controlada
- Repositorio GitHub remoto privado y datos de la residencia piloto

## Seguridad

Datos personales y de salud: acceso restringido por `residenciaId`, reglas en servidor, claims válidos en cada sesión y auditoría parcial de usuarios. El sistema no reemplaza el criterio profesional sanitario.
