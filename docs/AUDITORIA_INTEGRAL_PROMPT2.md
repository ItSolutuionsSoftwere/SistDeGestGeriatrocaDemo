# Auditoría integral — PROMPT 2

**Proyecto:** Sistema de gestión para residencias geriátricas (Angular 22 + Firebase JS SDK 13)
**Fecha:** 30/11/2026
**Alcance:** auditoría de solo lectura. No se modificaron funcionalidades ni se desplegó nada.
**Restricción vigente:** exclusivamente Firebase **Spark** (sin Blaze, sin tarjeta, sin facturación).

---

## 1. Verificaciones ejecutadas

| Verificación | Resultado |
|---|---|
| `npm run build` | OK. `main` 906,70 kB raw / 233,20 kB transfer. Warning: `layout.css` 5,02 kB vs presupuesto 5 kB (19 bytes). |
| `npm test -- --watch=false` | OK: **26 archivos, 108 tests**. |
| `npm --prefix functions run build` | OK (`tsc`). |
| `npm audit --audit-level=low` | **0 vulnerabilidades**. |
| `npm outdated` | `jsdom` 28→31, `typescript` 6.0.3→7.0.2, `vitest` 4.1.12→5.1.2 (actualizaciones mayores; no urgentes). |
| `npm run check:final` | **Falla honestamente**: `environment.production.ts` conserva `REEMPLAZAR_*` y falta `.firebaserc`. |
| Runtime en navegador | **No verificado**: no hay proyecto Firebase configurado, ni emuladores (falta Firebase CLI/Java en este entorno). |
| Reglas con emulador | **No verificado**: los tests de reglas son comprobaciones estáticas de texto, no pruebas de comportamiento. |

---

## 2. Arquitectura relevante

- **Angular 22 standalone**, rutas lazy, sin NgModules. `src/app/app.routes.ts`.
- **Sesión basada en custom claims** (`validar-claims.ts`), guards `authGuard` y `permisoGuard`.
- **Firebase JS SDK directo** (sin AngularFire): `src/app/firebase.ts`.
- **Firestore** con reglas extensas por residencia (`firestore.rules`, 699 líneas).
- **Storage** para logo, adjuntos de novedades y documentación (`storage.rules`).
- **Cloud Functions** (8 callables + 10 triggers) para usuarios, licencia, auditoría y trazabilidad (`functions/src/index.ts`, `functions/src/auditoria.ts`).
- **PDF/Excel/CSV** generados en el cliente (`jspdf`, `html2canvas`, `xlsx` en chunks lazy).
- **Layout responsive**: sidebar colapsable a 800 px; login a una columna a 820 px; tablas con `overflow-x`.

---

## 3. Qué funciona

- Compilación de producción y suite de tests.
- Login por email/contraseña de Firebase, alias `@geriatrico.test`, persistencia “Recordarme”.
- Construcción de sesión **solo desde claims**; rechazo de sesión sin `activo`, `residenciaId` o rol válido.
- Guards de ruta por sesión y por permiso; portal de familiares separado.
- CRUD de residentes, habitaciones/camas (batch atómico), personal, cuidados, medicamentos, administración, informes, novedades, incidentes, agenda, documental, planes y portal familiar.
- Reglas de Firestore con aislamiento por `residenciaId`, validación de documento anterior/nuevo y reglas de integridad referencial.
- Generación de PDF/CSV/Excel en el cliente.
- Documentación funcional y manual en `docs/`.
- `npm audit` sin vulnerabilidades.

## 4. Qué funciona parcialmente

| Funcionalidad | Depende de | Estado en Spark |
|---|---|---|
| Alta/edición/baja de usuarios | Cloud Functions (`crearUsuario`, `actualizarUsuario`, `eliminarUsuario`) | **No disponible** |
| Activación de licencia final | `activarLicencia` | **No disponible** (la app usa `LICENCIA_FINAL` por defecto) |
| Auditoría de sesión | `registrarAuditoria` | **No disponible** y **bloquea el login** (ver C1) |
| Auditoría automática | 10 triggers de Firestore | **No disponible** |
| Acceso auditado a documentos | `registrarAccesoDocumento` | **No disponible** |
| Usuario IT / desarrollador | `crearUsuarioIT`, `marcarDesarrollador` | **No disponible** |
| Logo institucional | Firebase Storage | **No disponible en Spark** |
| Adjuntos de novedades y documental | Firebase Storage | **No disponible en Spark** |
| Portal de familiares | Firestore + reglas | Funciona si existen datos/claims; sin Functions para altas |

## 5. Qué está incompleto

- Sin pruebas E2E ni smoke test de navegador.
- Sin pruebas de reglas contra el emulador (solo asserts de texto).
- Sin CSP en headers de Hosting (solo `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`).
- Sin App Check.
- Sin persistencia offline de Firestore configurada (caché en memoria por defecto).
- Sin backups automáticos ni script de export/restore probado.
- Sin `.firebaserc` ni `environment.production.ts` real.
- Sin admin creado en un proyecto real (solo seed de emulador).
- Sin FCM/push (solo notificaciones internas).
- Sin compras/stock ni firma digital certificada (documentado como fuera de alcance).

---

## 6. Errores y riesgos

### Críticos (bloquean publicación en Spark)

**C1. El login depende de Cloud Functions.**
`auth.service.ts:66` espera `registrarAuditoriaSesion()`, que en `:93` hace `await httpsCallable(functions, 'registrarAuditoria')`. Si Functions no está desplegado (Spark), una contraseña válida **falla al ingresar**.
Además `logout()` (`:85`) espera la misma función: si falla, **no cierra sesión**.

**C2. Firebase Storage no está disponible en Spark.**
La tabla oficial de precios de Firebase marca Cloud Storage como “Not applicable” en Spark (consultada 30/11/2026). Se rompen:
- logo (`configuracion.service.ts:100-102`),
- adjuntos de novedades (`novedades.service.ts:102-104`),
- adjuntos documentales (`documental.service.ts:192-194`).
Las reglas de `storage.rules` quedan sin efecto útil.

**C3. Configuración de producción incompleta.**
`src/environments/environment.production.ts` conserva `REEMPLAZAR_*`; falta `.firebaserc`. `check:final` falla por diseño.

**C4. El script de despliegue no sirve para Spark.**
`tools/deploy-real.js:111-115` despliega `functions`; en Spark el deploy falla. Hace falta una variante que despliegue solo `firestore:rules,firestore:indexes,storage,hosting` (y Storage tampoco aplica en Spark).

**C5. Publicar no crea el administrador.**
Ni `deploy-real.js` ni el deploy de Hosting crean el usuario admin. Sin un paso explícito (Admin SDK/Consola), no se puede ingresar.

### Altos

**A1. Actualización de usuario no atómica y en orden riesgoso.**
`functions/src/index.ts:201-217`: primero se escriben los claims y después `updateUser` (email/contraseña). Si `updateUser` falla (por ejemplo, email ya usado), los claims ya cambiaron y Firestore no se actualizó → estado inconsistente.

**A2. Alta de usuario no atómica.**
`index.ts:113-138`: se crea el usuario en Auth antes de claims y Firestore. Si falla un paso posterior, queda un usuario huérfano.

**A3. Licencia “fail-open”.**
`licencia.service.ts:19` inicializa en `LICENCIA_FINAL`; `cargar()` (`:39-43`) deja ese valor si la lectura falla. Un error de red podría saltar el vencimiento de una demo.

**A4. Sin CSP.**
`firebase.json` no define `Content-Security-Policy`. Reduce defensa ante XSS. Requiere permitir Google Fonts y dominios Firebase.

**A5. Sin App Check.**
Las callables y Firestore no tienen atestación de app; expuestas a abuso y consumo de cuota gratuita.

**A6. Seguridad no probada en comportamiento.**
`src/app/core/seguridad/reglas.spec.ts` solo verifica que el texto de las reglas contenga ciertas cadenas. No se ejecutaron pruebas reales contra el emulador.

### Medios

- **M1.** `crearUsuario` no traduce `auth/email-already-exists` a un error claro (`index.ts:113`).
- **M2.** `marcarDesarrollador` no maneja `getUserByEmail` inexistente (`index.ts:427`).
- **M3.** El alias sin `@` solo resuelve a `@geriatrico.test`; usuarios con email real deben escribir el email completo (`auth.service.ts:58-60`).
- **M4.** Sin persistencia offline (`persistentLocalCache` no configurado).
- **M5.** `main` en 906 kB raw / 233 kB gzip, cerca del warning de 950 kB (`angular.json:50`).
- **M6.** `environment.local.ts` no existe; `npm run serve:local` falla hasta copiar `environment.local.example.ts`.
- **M7.** Credencial inicial documentada en manual/seed; debe rotarse y no reutilizarse.
- **M8.** Fuentes de Google externas; sin CSP y con posible bloqueo en redes restringidas.
- **M9.** `crearUsuario` no valida alias duplicado (`usuario`).
- **M10.** `notificaciones` no valida que `incidenteId` pertenezca a la residencia (`firestore.rules:516-530`).
- **M11.** `auditarEscritura` compara con `JSON.stringify`; puede generar ruido por orden de claves (`functions/src/auditoria.ts:137`).

### Bajos

- Asignación de camas con `writeBatch` (atómico, no aislado): dos asignaciones concurrentes podrían pisarse (`habitaciones.service.ts:100-131`).
- `README.md` muestra caracteres mal codificados en consola Windows (verificar codificación del archivo antes de publicar).
- Sin `robots.txt`/`sitemap` (no crítico para app privada).

---

## 7. Funcionalidades que requieren servicios pagos

| Servicio | Plan | Alternativa gratuita |
|---|---|---|
| Cloud Functions (8 callables + 10 triggers) | **Blaze** | No desplegar; adaptar la app para degradar con avisos y crear admin con Admin SDK local. |
| Cloud Storage (logo/adjuntos) | **No disponible en Spark** | Deshabilitar subidas; permitir logo por URL externa o texto; adjuntos fuera de alcance. |
| Backups administrados de Firestore | Blaze (export administrado) | Export JSON con Admin SDK (sin costo) y restauración manual verificada. |
| App Hosting | Requiere facturación | Firebase Hosting clásico (incluido en Spark). |
| Phone Auth (SMS) | Pago por SMS | Email/contraseña (ya usado). |
| FCM | Gratis | No implementado; no bloquea. |
| App Check | Gratis | Se puede evaluar; no bloquea. |

**Conclusión:** en Spark se puede publicar **Hosting + Authentication + Firestore + reglas + índices**. No se puede publicar Functions ni usar Storage.

---

## 8. Qué corregir antes de publicar

### Obligatorio
1. Hacer **no bloqueantes** las llamadas de auditoría de sesión (login y logout) y avisar la limitación.
2. Definir el alcance Spark:
   - ocultar/deshabilitar usuarios, licencia, IT y auditoría documental con mensajes claros, o
   - mantenerlas fuera de la UI y administrar usuarios con script local.
3. Deshabilitar subidas a Storage (logo/adjuntos) con mensaje claro; conservar configuración por texto/URL.
4. Crear variante Spark de despliegue (sin `functions` ni `storage`).
5. Configurar `environment.production.ts` real y `.firebaserc`.
6. Crear el admin inicial con Admin SDK (service account fuera del repo) y rotar la contraseña.
7. Ejecutar `check:final`, build, tests y smoke real de login + un CRUD.
8. Backup exportado y restauración verificada.

### Recomendado
9. Agregar CSP y HSTS en `firebase.json`.
10. Evaluar App Check.
11. Corregir orden/atomicidad de `actualizarUsuario` y `crearUsuario` (aunque Functions no se despliegue en Spark, deja el código sano para el futuro).
12. Mapear errores de Auth a mensajes claros.
13. Pruebas de reglas con emulador (requiere Java) y un smoke E2E mínimo.
14. Revisar presupuesto de bundle y codificación de README.

---

## 9. Plan de corrección priorizado

**Fase 0 — Decisión y alcance (sin cambios)**
- Confirmar Spark y aceptar las limitaciones: sin Functions, sin Storage, backups manuales.

**Fase 1 — Adaptación Spark (crítico)**
- `auth.service.ts`: `try/catch` en auditoría de sesión; login/logout nunca dependen de Functions.
- UI: avisos de “no disponible en este plan” para usuarios, licencia, IT y adjuntos.
- `configuracion.service.ts`, `novedades.service.ts`, `documental.service.ts`: bloquear subidas con mensaje.
- `tools/deploy-spark.js`: solo `firestore:rules,firestore:indexes,hosting`.
- `docs/` y PDF: actualizar alcance real.

**Fase 2 — Configuración Firebase real**
- Crear proyecto Spark, habilitar Auth (email/contraseña) y Firestore.
- Escribir `environment.production.ts` y `.firebaserc` local (no versionado).
- Crear admin con script Admin SDK; verificar claims y perfil.
- Desplegar reglas/índices/hosting.

**Fase 3 — Verificación**
- `npm run check:release` (con `check:final` en verde).
- Smoke: login admin, cambio de contraseña, alta de residente, habitación/cama, informe PDF.
- Revisar consola del navegador y errores de red.

**Fase 4 — Respaldo y publicación**
- Export JSON con Admin SDK; verificar restauración en un proyecto de prueba.
- Publicar Hosting; documentar URL, versión y rollback.

**Fase 5 — Endurecimiento**
- CSP/HSTS, App Check, pruebas de reglas con emulador, E2E.

---

## 10. Limitaciones de esta auditoría

- No se ejecutó la app en navegador ni con emuladores: no hay Firebase CLI ni Java en el entorno.
- No se probaron reglas contra el emulador.
- No se validó el login real porque no existe un proyecto Firebase configurado ni un admin creado.
- No se modificó código funcional en esta etapa.
