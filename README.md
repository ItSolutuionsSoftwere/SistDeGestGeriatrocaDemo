# IT Solutions Software — Gestión Integral para Residencias Geriátricas

Proyecto **nuevo e independiente** del sistema de órdenes de trabajo. De aquel solo se reutilizó el login sin imagen de fondo (UI y estilos); la autenticación, los modelos y las reglas son propias.

## Stack

- Angular 22 (standalone components, rutas lazy-loaded)
- Firebase JS SDK 13 (Authentication, Firestore, Storage, Functions) — sin AngularFire para evitar acoplamiento de versiones
- TypeScript 6.0, Node 24.17, npm 11.13
- CSS propio (sin CoreUI)

## Estado actual — MVP + módulos PROMPT 02–11 + auditoría final (PROMPT 12, v1.12.0)

- Login adaptado a Firebase Authentication, con recuperación de contraseña y persistencia opcional (*Recordar credenciales*)
- Guard de sesión y guard por permiso, layout responsive con sidebar/header y logout
- Sesión construida **solo desde custom claims**; claims inactivos, sin residencia o con rol inválido cierran la sesión
- Dashboard con métricas reales y configuración institucional persistida en `residencias/{residenciaId}`
- Usuarios: alta, edición, activación/desactivación y claims gestionados por Cloud Functions
- Residentes: alta, edición, estados, ingreso/egreso, búsqueda, filtro y ficha con contactos responsables
- Habitaciones y camas: alta, edición, capacidad, estado y asignación/liberación atómica con `writeBatch`
- Personal: fichas, turnos y licencias con aprobación/rechazo restringida al administrador
- Cuidados: registros inmutables con autor automático, sin edición ni borrado
- Medicamentos: indicaciones por profesional (sin cálculos automáticos ni firma digital certificada) y administraciones con confirmación explícita; indicador, administrador y confirmante
- Administración económica: cargos, pagos atomicamente vinculados, anulación de cargos pendientes y recibo imprimible
- Informes: listados configurables con exportación **CSV + Excel + PDF**, metadata/logo, permisos y residencia
- Novedades y turnos, incidentes, agenda/alertas, documentación, portal familiar, auditoría server-side y planes individuales de atención
- Reglas de Firestore y Storage con aislamiento por `residenciaId`, validación de propiedad anterior/nueva e integridad referencial
- Cloud Functions con validación de roles/permisos, operaciones críticas y **auditoría server-side**
- Componentes compartidos: `state-view`, `confirm-dialog` y `search-field`
- Entornos separados (desarrollo, pruebas/emuladores, local y producción) con file replacements en Angular
- Hosting con rewrites SPA, cache diferenciado y headers de seguridad básicos
- Documentación de publicación, manual, alta de residencias, backups y arquitectura

**No se publicó nada, no se usaron datos reales ni clínicos y no se modificó el proyecto original de órdenes de trabajo.**

## Documentación

| Documento | Contenido |
|---|---|
| `docs/AUDITORIA_SEGURIDAD.md` | Matriz prueba / resultado / evidencia / error / corrección y riesgos pendientes |
| `docs/CHECKLIST_PUBLICACION.md` | Checklist, pasos de despliegue controlado, rollback y pendientes |
| `docs/DOCUMENTACION_TECNICA.md` | Arquitectura, modelo de datos, claims, reglas, índices, entornos y operación |
| `docs/MANUAL_USUARIO.md` | Manual breve por rol y flujos del MVP |
| `docs/ALTA_NUEVA_RESIDENCIA.md` | Procedimiento para registrar residencias sin mezclar datos |
| `docs/RESPALDOS_Y_RESTAURACION.md` | Estrategia de backup/restauración (no ejecutada) |
| `docs/AUDITORIA_FINAL_PROMPT12.md` | Auditoría integral PROMPT 12, hallazgos, correcciones, pendientes |
| `docs/MATRIZ_PRUEBAS_PROMPT12.md` | Matriz de pruebas PROMPT 12 |
| `docs/REGISTRO_VERSION_PROMPT12.md` | Versión 1.12.0 y cambios |
| `CHANGELOG.md` | Registro de versiones |

## Configuración inicial (requerida antes de `ng serve`)

1. Crear un proyecto Firebase **separado de producción** para desarrollo/pruebas.
2. Habilitar Authentication → proveedor **Correo electrónico/contraseña**.
3. Crear Firestore Database y Storage.
4. Copiar `.firebaserc.example` a `.firebaserc` (ignorado por git) y completar los IDs de proyecto.
5. Para desarrollo real, copiar `src/environments/environment.local.example.ts` a `environment.local.ts` (ignorado por git) y completar la configuración. Para pruebas con emuladores no hace falta: usar la configuración `testing`.
6. Aplicar reglas en el proyecto de desarrollo/pruebas:

```bash
npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage --project desarrollo
```

7. Crear usuarios con Admin SDK asignando los claims `residenciaId`, `rol`, `permisos` y `activo: true`:

```js
await admin.auth().setCustomUserClaims(uid, {
  residenciaId: 'residencia-piloto',
  rol: 'Administrador',
  activo: true,
  permisos: [] // opcional; si falta o `[]` se infiere del rol
});
```

8. Crear el documento `usuarios/{uid}` con `{ nombre, email, residenciaId, rol, activo: true }`.
9. Desplegar las Cloud Functions:

```bash
cd functions && npm install && npm run build && npm run deploy
```

> Las reglas de Firestore leen los claims, no el `localStorage`. Un cambio de rol requiere refrescar el token del usuario.

## Comandos

```bash
npm install
npm start                 # desarrollo (environment.development.ts)
npm run serve:test        # pruebas contra emuladores (environment.emuladores.ts)
npm run serve:local       # proyecto de desarrollo real (environment.local.ts)
npm run build             # build de producción (environment.production.ts)
npm run build:prod        # explícito, equivalente al anterior
npm test                  # pruebas en modo watch
npm test -- --watch=false # una sola ejecución
npm run check:release     # build + pruebas + audit
npx firebase-tools emulators:start
```

Los emuladores están definidos en `firebase.json`: Auth 9099, Functions 5001, Firestore 8080, Hosting 5000 y Storage 9199.

## Estructura

```
src/app/
  core/
    auth/          login, AuthService, guard, validación de claims
    firestore/     helper de propiedad por residencia
    permissions/   roles y permisos
    models/        tipos de datos
    services/      configuración de residencia
    seguridad/     pruebas de aislamiento, reglas y publicación
  features/
    dashboard/ configuracion/ usuarios/ residentes/ habitaciones/
    personal/ cuidados/ medicamentos/ administracion/ informes/
    novedades/ incidentes/ agenda/ documental/ portal-familiares/ auditoria/ planes-atencion/
  shared/components/  state-view, confirm-dialog, search-field
  layout/             sidebar + header responsive
  firebase.ts         inicialización y conexión a emuladores
  app.routes.ts
src/environments/     development, test, production, local.example
functions/src/index.ts
```

## Auditoría y pruebas

Ver `docs/AUDITORIA_SEGURIDAD.md` para la matriz completa.

- `npm test -- --watch=false`: **108 pruebas automatizadas**
- `npm run build`: compilación de producción sin errores
- `npm audit --audit-level=high`: 0 vulnerabilidades
- `functions npm run build`: compilación sin errores

## Pendiente conocido

- Configuración Firebase real: todos los archivos de entorno versionados conservan valores `REEMPLAZAR_*`.
- Reglas ejercidas en emulador en pasadas previas; **prueba runtime A vs B completa pendiente en PROMPT 12**.
- Backup/restauración no ejecutados; política de retención de datos de salud sin definir.
- Auditoría server-side; **`registrosCuidados` inmutable**; no full Functions E2E PROMPT 12; **`compras/stock` no implementado**.
- CSP restrictivo, accesibilidad con lector de pantalla y responsive en dispositivos reales pendientes.
- Repositorio GitHub remoto privado y nombre de la residencia piloto sin definir.
- **No se publicó ni se cambió el proyecto Firebase de producción.**

## Seguridad

Datos personales y de salud: acceso restringido por `residenciaId`, reglas en servidor, claims válidos, `rol`/`permisos`, `Familiar` sin acceso clínico/privado y **auditoría server-side `write:false`**. El sistema no reemplaza el criterio profesional sanitario.
