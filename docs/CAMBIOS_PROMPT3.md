# PROMPT 3 — Correcciones y optimización

**Fecha:** 30/11/2026
**Restricción:** solo Firebase **Spark** (sin Blaze, sin tarjeta, sin facturación).
**Alcance:** correcciones de código y configuración. No se desplegó nada ni se tocaron datos reales.

---

## 1. Resumen

| Área | Resultado |
|---|---|
| Compilación | `npm run build` OK, sin warnings de presupuesto |
| Tests | **27 archivos / 116 tests** OK |
| Functions | `npm --prefix functions run build` OK |
| Dependencias | `npm audit --audit-level=high` → **0 vulnerabilidades** |
| Runtime real | **No verificado**: no hay proyecto Firebase configurado ni emuladores (falta Firebase CLI/Java) |

---

## 2. Correcciones realizadas

### 2.1 Críticas (bloqueaban el uso en Spark)

**`src/app/core/auth/auth.service.ts`**
- La auditoría de sesión ya no bloquea el login ni el logout: se ejecuta dentro de `try/catch` y el ingreso se dispara sin esperarla (`void this.registrarAuditoriaSesion(...)`).
- Si Cloud Functions no está desplegada, una contraseña válida ahora inicia sesión igual.

**`src/app/core/firebase-errores.ts` (nuevo)**
- Centraliza la traducción de errores de Firebase:
  - `functions/not-found` / `functions/unimplemented` → “función no disponible en este entorno (requiere Cloud Functions, fuera del plan Spark)”.
  - errores `storage/*` → “Firebase Storage no está disponible en el plan Spark o no tenés permiso”.
  - conserva el mensaje de negocio del servidor cuando la Function sí existe.

**Servicios que llaman Functions**
- `features/usuarios/usuarios.service.ts`: alta, edición y baja muestran el error normalizado.
- `core/auth/acceso-it.service.ts`: alta de acceso IT normalizada.
- `core/licencia/licencia.service.ts`: credencial y activación normalizadas; la lectura de licencia informa un error claro sin romper la app.
- `features/documental/documental.service.ts`: el registro de acceso auditado es *best-effort* y ya no impide abrir un documento.

**Subidas a Storage**
- `core/services/configuracion.service.ts` (logo), `features/novedades/novedades.service.ts` y `features/documental/documental.service.ts` envuelven `uploadBytes` y muestran un mensaje claro si Storage no está disponible.
- No se eliminaron los módulos ni los controles: si el proyecto tuviera Storage, siguen funcionando.

### 2.2 Seguridad

**`firebase.json`**
- Se agregó `Content-Security-Policy` con `script-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`.
- Se agregó `Strict-Transport-Security` (HSTS).
- Los headers de seguridad ahora aplican a `**` (todas las respuestas), no solo a `index.html`.
- Se mantiene `Cache-Control: no-cache` para `index.html` y cache inmutable para assets.

**`angular.json`**
- En producción se desactivó el CSS crítico en línea (`optimization.styles.inlineCritical: false`).
- Motivo: Angular inyecta un `<script>` inline para activar ese CSS; con `script-src 'self'` quedaba bloqueado y la app se veía sin estilos. Se verificó en `dist/.../index.html` que ya no hay scripts inline.
- `style-src` conserva `'unsafe-inline'` porque Angular inyecta estilos de componentes y fuentes en línea.

**`functions/src/index.ts`** (aunque Functions no se despliegue en Spark, se dejó el código sano)
- `crearUsuario`: mapea `auth/email-already-exists` a un error claro y hace *rollback* (borra el usuario de Auth) si fallan claims o perfil.
- `actualizarUsuario`: primero actualiza email/contraseña y después los claims; si el email ya existe, no se cambian los permisos.
- `marcarDesarrollador`: maneja `auth/user-not-found`.

### 2.3 Publicación en Spark

**`tools/deploy-spark.js` (nuevo) y script `deploy:spark`**
- Despliega **solo** `firestore:rules,firestore:indexes,hosting`.
- No despliega Functions ni Storage.
- Exige `CONFIRM_PRODUCTION`, `FIRESTORE_BACKUP`, `AUTH_BACKUP` y `CONFIRM_BACKUP_VERIFIED=1`.
- Escribe `environment.production.ts`, crea `.firebaserc` local si falta, y ejecuta tests, build de producción, auditoría, build de Functions y `check:final`.
- Procedimiento completo en `docs/PUBLICACION_SPARK.md`.

### 2.4 Diseño y rendimiento

- `src/app/layout/layout.css`: se eliminó el warning de presupuesto (5,02 kB → por debajo de 5 kB) sin cambios visuales relevantes.
- No se modificaron rutas, guards, formularios ni la estructura visual.

---

## 3. Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| `npm run build` | OK — `Initial total` 912,64 kB (234,74 kB transfer), **sin warnings** |
| `npm test -- --watch=false` | **27 archivos / 116 tests OK** |
| `npm --prefix functions run build` | OK |
| `npm audit --audit-level=high` | 0 vulnerabilidades |
| `node --check tools/deploy-spark.js` | Sintaxis OK |
| `npm run check:final` | Falla **a propósito**: `environment.production.ts` sigue con `REEMPLAZAR_*` y falta `.firebaserc` (se crean recién con un proyecto real) |
| CSP en build real | Verificado en `dist/.../index.html`: no quedan scripts inline |

**Tests nuevos**
- `src/app/core/firebase-errores.spec.ts`: detección de Functions/Storage no disponibles y conservación de mensajes de negocio.
- `src/app/core/seguridad/publicacion.spec.ts`: CSP/HSTS, script `deploy:spark` sin Functions/Storage, y auditoría de sesión no bloqueante.

---

## 4. Limitaciones de Spark informadas (no reemplazadas sin autorización)

1. **Cloud Storage no está disponible en Spark.** Logo, adjuntos de novedades y documental no se pueden subir. La app muestra un aviso claro y el resto sigue funcionando. Alternativa propuesta: permitir el logo por URL externa (requiere decisión y cambio de UI).
2. **Cloud Functions no está disponible en Spark.** Usuarios, activación de licencia, auditoría server-side y triggers no operan. La app degrada con mensajes claros; la creación del administrador queda a cargo de un script con Admin SDK.
3. **Backups administrados de Firestore** requieren Blaze. Alternativa: export JSON con Admin SDK (documentado).

No se introdujo ningún servicio pago ni se habilitó Blaze.

---

## 5. Pendientes

### Antes de publicar
- Crear el proyecto Spark real y el administrador con Admin SDK (claims + perfil).
- Completar `environment.production.ts` y `.firebaserc` (los genera `deploy:spark`).
- Ejecutar y verificar el backup de Firestore y Auth.
- Smoke test real de login, cambio de contraseña, un CRUD y un PDF.
- Validar la CSP en staging (Auth/Firestore/Google Fonts).
- Decidir si se agrega logo por URL externa.

### Recomendados (no bloquean)
- Pruebas de reglas contra el emulador (requiere Java) y un E2E mínimo.
- App Check.
- Revisar atomicidad de `eliminarUsuario` y de la asignación de camas.
- Paginación/consultas indexadas antes de volúmenes reales.
- Normalizar la codificación de `docs/CHECKLIST_PUBLICACION.md` y `README.md` (tienen bytes no UTF-8).
- Actualizaciones mayores de dependencias (`jsdom`, `typescript`, `vitest`) en una rama aparte.

---

## 6. Archivos modificados

- `src/app/core/auth/auth.service.ts`
- `src/app/core/auth/acceso-it.service.ts`
- `src/app/core/firebase-errores.ts` (nuevo) y `.spec.ts` (nuevo)
- `src/app/core/licencia/licencia.service.ts`
- `src/app/core/services/configuracion.service.ts`
- `src/app/features/documental/documental.service.ts`
- `src/app/features/novedades/novedades.service.ts`
- `src/app/features/usuarios/usuarios.service.ts`
- `src/app/core/seguridad/publicacion.spec.ts`
- `src/app/layout/layout.css`
- `firebase.json`, `angular.json`, `package.json`
- `functions/src/index.ts`
- `tools/deploy-spark.js` (nuevo)
- `docs/PUBLICACION_SPARK.md` (nuevo)
