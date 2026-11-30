# AUDITORÍA FINAL — PROMPT 12

**Fecha:** 30/11/2026  
**Versión auditada:** 1.11.0 + cambios PROMPTS 02–12 (no publicada; versión emitida 1.12.0).  
**Nombre del sistema:** IT Solutions Software — Sistema de Gestión y Administración para Residencias Geriátricas.  
**No se declara COMPLETAMENTE TERMINADO.** Hay pendientes y límites; no hay publicación ni datos reales.

---

## 1. Alcance y entorno independiente

- Revisión estática de `src/app`, `functions`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `angular.json`, `package.json`, `docs`, `README`, `tools`.
- **Entorno de prueba independiente de producción:** `npm test` + Firebase emuladores `demo-geriatrico` / proyecto ficticio. **Datos ficticios.** No se usó información clínica real. Residente `Pérez, Juan`, `residente-demo`, usuarios `demo@geriatrico.test`, `familiar@geriatrico.test`, `Administrador Demo`, `Familiar Demo`, `residencia-piloto` / `residencia-a/b`, `residencia-prueba`.
- **No se accedió a un proyecto Firebase real. No se publicó. No se modificaron datos reales.**
- Revisión en navegador con emuladores previamente ejecutada para módulos; **en esta pasada PROMPT 12 no se declara E2E completo contra emulador de Functions para todas las funciones nuevas**. Se ejecutó build/tests/functions y se reutilizaron evidencias previas; **ver matriz**.
- **No hay acceso a medir dispositivos físicos PC/notebook/tablet ni lector de pantalla real.** `media queries`, `aria`, `app-state-view`, `confirm-dialog` revisados; **no aprobado como accesibilidad profesional**.

---

## 2. Resultados de ejecución (esta pasada)

| Check | Resultado | Evidencia |
|---|---|---|
| `npm test -- --watch=false` | ✅ **108/108**, 26 archivos | salida Vitest |
| `npm run build` (producción) | ✅ sin error; build completo | `dist/gestion-geriatrica` |
| `npm audit --audit-level=high` | ✅ **0 vulnerabilidades** | |
| `npm --prefix functions run build` | ✅ `tsc` | `functions/lib` |
| `npm run build:test` | ✅ en pasadas previas | emuladores |
| `firestore.rules` recarga | ✅ previas "Rules updated" | emulador; **no test A/B completo en esta pasada** |
| `storage.rules` | ✅ compilado previo; **Storage raw bloqueado para `Familiar`** | revisión; **no re-test exhaustivo** |
| Errores de consola | ✅ **sin errores app en navegador** en pasadas; se observó **transitorio `accounts:lookup` 400** y **`unauthorized` Storage** durante seeding/reglas iterativas**; no es app estable; ver errores |

**`firestore.rules` `auditoria` read `rolEn(['Administrador'])`, `write: if false`.**

---

## 3. Módulos existentes (originales + nuevos)

### Originales
- **Login / recuperación:** `LoginComponent`, `AuthService`, `authGuard`, `setPersistence`, `sendPasswordResetEmail`. Email/contraseña. `auth.service` `login` `signInWithEmailAndPassword`, `recuperarAcceso`. **Recuperación no probada E2E con correo real.** Sesión inválida/inactiva cierra. `permisos:[]` corregido. `Familiar` redirige `/portal-familiares`. **`returnUrl` no implementado**; login siempre `/dashboard`, `portalFamiliaresGuard`.
- **Dashboard** `PROMPT 07`.
- **Ayuda** `Ayuda`, manual compilado + `NOVEDADES`; **no actualizado en `ayuda.model.ts` con todo PROMPT 12; ver manual actualizado `docs/MANUAL_USUARIO`.**
- **Configuración** branding, `ConfiguracionService`, `residencias`, `Storage` logo, `portalFamiliaresHabilitado`, `Roles`, `usuarios`, `control-interno`, licencia.
- **Usuarios** `crearUsuario`, `actualizarUsuario`, `permisos`, `rol`, `activo`, `revokeRefreshTokens`, `auditoria`. `permisos:[]`. **`crearUsuario` no atómico.**
- **Residentes / contactos.** `registrosCuidados` etc. `confirmarResidencia`, `residenteDeMiResidencia`. **No historia clínica completa.**
- **Habitaciones / camas.** `writeBatch`, `actualizarCama`, `asignarResidente`, `liberarResidente`. `camas`/`habitaciones`. 
- **Personal** `turnos`, `licencias`, `listarTodosLosTurnos`. 
- **Cuidados** `registrosCuidados`, **inmutable**. `planId`, `planActividadId`, `origen`. **No update/delete.** `docs/MANUAL` "nuevo aclaratorio" **no crea `correccionDe`; solo nuevo registro**. 
- **Medicamentos** `indicacionesMedicacion`, `administracionesMedicacion`, `confirmado`, `administradoPor`, `confirmadoPor`, `horarios`. `validarAdministracion`. **No `resultado` field**; **no certified signature**; no doble verificación; no stock; no cálculo dosis. **`docs` obsoleta sobre `resultado` corregida.**
- **Administración económica** `cargosYPagos`, `runTransaction`, `numeroRecibo`, `registrarPago`, `anularCargo`, `recibo`. **`numeroRecibo` aleatorio no secuencial; sin pagos parciales; `vencimiento` inconsistente.**
- **Informes** `PROMPT 11`.
- **Control interno** `horasDesarrollo`, `configuracionDesarrollo`, `cronometro`, PDF, `itSolutions`, `desarrollador`, `licencias`, `credencialesLicencia`, `crearUsuarioIT`, `marcarDesarrollador`. `auditoria`. **`PROMPT 08` `cambios permisos` etc.**

### Nuevos
- **PROMPT 02** `novedades`, `entregasTurno`, `novedades`, `documentos? no`. 
- **PROMPT 03** `incidentes`.
- **PROMPT 04** `actividadesAgenda`, `notificaciones`, escalamiento.
- **PROMPT 05** `documentosLegajo`, `documentosAutorizadosFamiliares`, adjuntos, `registrarAccesoDocumento`, `historial`, `aceptaciones`, `nivelAcceso`, `alertaVencimientoEnviada`.
- **PROMPT 06** `autorizacionesFamiliares`, `solicitudesVisitas`, `comunicacionesFamiliares`, `notificacionesFamiliares`, `solicitudesAdministrativasFamiliares`, `documentosAutorizadosFamiliares`, `residentesFamiliares`? (modelo/helper, no se usa como colección persistida actualmente) `Familiar`.
- **PROMPT 07** dashboard.
- **PROMPT 08** `auditoria`, `registrarAuditoria`, `registrarAccesoDocumento`, `auditar*`.
- **PROMPT 09** `planesAtencion`.
- **PROMPT 11** `aCsv`, `aExcel`, `jsPDF`.
- **PROMPT 12** `1.12.0`, `docs`, `CHANGELOG`, `permisos`.

---

## 4. Persistencia real (no visual-only)

| Información | Colección | Observación |
|---|---|---|
| Config institucional | `residencias` + `Storage` `residencias/{id}/...` | logo; `portalFamiliaresHabilitado`. |
| Usuarios/claims | Firebase Auth + `usuarios` | `usuarios` escritura server. |
| Residentes/contactos | `residentes`, `contactos` | `residenciaId`. |
| Camas | `habitaciones`, `camas` | batch/transacciones; **`estado` cama puede ser manipulado vs `residenteId`** pendiente. |
| Personal | `personal`, `personal/{id}/turnos`, `licencias` | `rolInterno`. |
| Cuidados | `registrosCuidados` | inmutable. |
| Medicación | `indicacionesMedicacion`, `administracionesMedicacion` | no stock. |
| Economía | `cargosYPagos` | transacciones; no gasto real. |
| Novedades | `novedades`, `entregasTurno` | adjuntos; no borrado. |
| Incidentes | `incidentes` | no borrado; `correcciones`. |
| Agenda | `actividadesAgenda` | no borrado; `escalado`. |
| Documentos | `documentosLegajo`, `documentosAutorizadosFamiliares` | adjuntos; no borrado `documentosLegajo`; `documentosAutorizados... delete:false`. |
| Notificaciones | `notificaciones`, `notificacionesFamiliares` | no FCM. |
| Portal | `autorizacionesFamiliares`, `solicitudesVisitas`, `comunicacionesFamiliares`, `solicitudesAdministrativasFamiliares` | no clinical raw. |
| PIA | `planesAtencion` | no borrado. |
| Auditoría | `auditoria` | `write:false`. |
| IT | `horasDesarrollo`, `configuracionDesarrollo`, `licencias`, `credencialesLicencia` | `itSolutions`. |
| Compras/stock | **N/A** | no implementado. |
| Backup | **N/A** | no backup probado. |

**`residentesFamiliares`** aparece como `ResidenteFamiliar`/helper `idAutorizacionFamiliar`, pero **no se persiste una colección `residentesFamiliares` actualmente**; `listarMisResidentes` deriva de `autorizacionesFamiliares`. `docs` no debe afirmar escritura en `residentesFamiliares`.

---

## 5. Seguridad: roles, permisos, residencia

- **`activo`, `residenciaId`, `rol`, `permisos`, `itSolutions`, `desarrollador`.** `sesionDesdeClaims`. `permisoGuard`, `authGuard`, `portalFamiliaresGuard`, `permiso` `reportes.ver`, etc.
- `roles`: **Administrador, Profesional, Cuidador, Administrativo, Familiar.** `Familiar` no admin; no panel; `authGuard` `/portal-familiares`.
- `permisos`: **`PERMISOS_POR_ROL`, `TODOS`, `PERMISOS_VALIDOS`.** `PROMPT 12` fixed `permisos:[]`. `Cuidador` no `planes.editar`. `Familiar` no `auditoria`, `documentos`, `cuidados`, `medicamentos`, `administracion`, `reportes`, `planes`, `portal-familiares.admin`.
- **`permisos` explícito no vacío puede reducir; no introducir `Permiso` desconocido; `rol` server.**
- **`PERMISOS_VALIDOS` functions** originalmente incompleto; actualizado `novedades`, `agenda`, `documentos`, `incidentes`, `portal-familiares.admin`, `turnos`, `auditoria.ver`, `planes`. 
- **`portalFamiliaresHabilitado`.** `portalFamiliaresGuard`. `Familiar` `rol`. `familiarPortalActivo`, `familiarAutorizado`, `permiso in autorizacion.permisos`. `nivelAcceso`. **No clínica/privado sin permiso explícito**; no raw `registrosCuidados`, `documentosLegajo`, `Storage` `esDeMiResidencia` `rol!='Familiar'`. `documentosAutorizados...`.
- **Aislamiento `residenciaId`:** `lecturaPropia`, `escrituraPropia`, `actualizacionPropia`, `borradoPropio`, `esDeMiResidencia`, `residenteDeMiResidencia`, `habitacion...`, `personal...`, `esDeMiResidencia` Storage. `confirmarResidencia`. `actividad` etc. **Necesita test A vs B real; no re-ejecutado completo PROMPT 12.**
- **`Familiar` cannot `auditoria`, `documentosLegajo`, `registrosCuidados`, `indicaciones`, `cargos`.**
- **`documentosLegajo` `nivelAcceso`:** `Confidencial` read role; `documentos.ver` app; `documentos.administrar`. `registrarAccesoDocumento` server. `documentosAutorizados` `documentos.autorizados`. **No acceso clínico para familiar.**
- **No `firebaseConfigured`** `REEMPLAZAR`. **No production.**
- **`firestore.rules` `auditoria` `write:false`.**
- **`auditar...`.**
- **No `functions` `contexto` hardening on `marcarDesarrollador` `residenciaDestino`.** Hallazgo.

---

## 6. Firestore / Storage

### Firestore
`firestore.rules`. `lecturaPropia` no `Familiar`. `noEsFamiliar`, `noEsFamiliar`. `escrituraPropia` `noEsFamiliar` `licenciaPermiteEscritura`. `actualizacionPropia`, `borradoPropio`. `rolEn`. `activo`. `residencia`. `notificaciones`. 
`firestore.indexes.json`: **no vacío**; índices `documentosLegajo`, `auditoria`. `orderBy`. 
`firebase.json`. `firestore.emulator`. 

### Storage
`storage.rules`. `residencias/{id}` + `fileName`. `esDeMiResidencia` **`rol!='Familiar'`.** `novedades`, `documentos`, logo. `request.resource.size`, `contentType`. `image/.*`, `application/pdf`. `request.resource==null && rol Administrador` delete. **No `auditoria` Storage.** 
`ConfiguracionService.subirLogo` `TAMANO_MAXIMO_LOGO=5MB`, `image/*`, `getDownloadURL`, `logoPath` server. `DocumentalService.subirAdjunto`, `NovedadesService.subirAdjunto` `10MB`. 
**Storage `getDownloadURL` token** sensible; `Familiar` blocked raw. **`documentosAutorizados` no adjuntos.**

---

## 7. Cloud Functions / críticas server

`functions/src/index.ts`, `functions/src/auditoria.ts`. `admin`. `contexto`. `soloAdministrador`, `soloPersonalIT`. `rolValido`, `permisosValidos`, `texto`. `revokeRefreshTokens`. `runTransaction`. `activarLicencia` `timingSafeEqual`, `scrypt`. `FieldValue.serverTimestamp`. `registrarAuditoriaServer`. `onDocumentWrittenWithAuthContext`. 
`npm --prefix functions run build`. 
**No deploy.** **`functions` emulator no completamente probado PROMPT 12.** 

### Auditoría server (`PROMPT 08`)
`registrarAuditoria` `inicio_sesion/cierre_sesion`, no `usuario` cliente. `registrarAccesoDocumento`. `auditoria` write false. Evento `usuario`, `usuarioNombre`, `usuarioEmail`, `fecha`, `hora`, `accion`, `entidad`, `referencia`, `registroAfectado`, `camposModificados`, `antes/despues` sanitized, `origen`. `/auditoria`. 
`auditarResidentes`, `auditarHabitaciones`, `auditarCamas`, `auditarIndicacionesMedicacion`, `auditarAdministracionesMedicacion`, `auditarCuidados`, `auditarIncidentes`, `auditarCargosYPagos`, `auditarDocumentosLegajo`, `auditarPlanesAtencion`. 
**`registrosCuidados` no update; `modificaciones cuidados` trigger si existe.** `usuarios` auditados por `crearUsuario`, `actualizarUsuario`, `crearUsuarioIT`, `marcarDesarrollador`, no trigger `usuarios`. `documentos` access `documentosLegajo`; `documentosAutorizados` no `registrarAcceso`. `notificaciones` no. `horas`. `credenciales`. `licencia`. 

### Non-atomic
`crearUsuario` no rollback Auth. `pago` transacción. `cama` `writeBatch` + lectura outside. `hora`. `activar`. 
**`Cuidados` inmutable.**

---

## 8. Notificaciones

- `notificaciones`: `NotificacionesService`, `notificaciones`, `ROLES_NOTIFICADOS`, `modulo`, `referenciaId`, `incidenteId`, `leida`, `listarNoLeidas`, `marcarLeida`, `crearParaIncidente`, `crearGenerica`. `layout`. 
- `PROMPT 03` `incidentes` `prioridad`. 
- `PROMPT 04` `agenda` escalado. 
- `PROMPT 05` `documentos` `alertaVencimientoEnviada`. 
- `PROMPT 06` `notificacionesFamiliares`. 
- **No FCM / email / SMS. No push.** 
- `auditoria` `PROMPT 08`. 

---

## 9. Generación documentos / exportaciones

- `jsPDF`: incidente PDF, horas PDF, informes PDF. 
- `documentos`: `documentosLegajo` + `Storage`, PDF/images, `adjuntos`, `historial`, `aceptaciones`, `nivelAcceso`, `registrarAcceso`. **No firma digital certificada.**
- **`PROMPT 11`:** `CSV`, `Excel SpreadsheetML`, `PDF`, metadata `nombre residencia`, `logo`, `fecha`, `periodo`, `usuario`. `escaparCsv` + anti CSV injection, `aExcel`, `dataUrl`. **No `compras/stock`.** `documentosAutorizados`. 
- **`registrosCuidados`.** 
- `responsive`. 

---

## 10. Diseño adaptable / botones / formularios / rendimiento

- `Angular standalone`, `RouterLink`, `ReactiveFormsModule`, `Validators`, `FormGroup`, `signal`, `computed`. `app-state-view`, `confirm-dialog`, `search-field`. `material-symbols`. `app-state-view`. 
- `@media max-width`, `minmax`, `overflow-x`. PC/notebook/tablet CSS. **No E2E mobile.** `layout` `menu`. 
- `responsive`. 
- **`ConfirmDialog` `(keydown.escape)` on non-focusable `<div>`, no focus trap; `aria-modal`.** pendiente. 
- `cuidados` UTC `new Date().toISOString().slice(0,10)` pendiente. `administracion` `hoy()` UTC. `CSV`. 
- `Promise.all`, `tareas`. `no onSnapshot` (mostly) in app; `setInterval` `ngOnDestroy`; `orderBy`. 
- `getDocs` no `limit`. `firestore.indexes`. `auditar`. `Reload`. `page`. 
- `app budget` 950. 
- `URL.revokeObjectURL` `setTimeout`. `addImage`. 
- `firebaseConfigured`. `cargando`, `error`, `vacio`. 

### Errores de consola observados
- **No app errors** en pantallas demo; **transitorio `accounts:lookup` 400** en emulador cuando sesión restaurada/token; **`Firebase Storage unauthorized`** al re-testar reglas Storage antes de reinicio/seed. No se afirma estable producción. 
- `network` transitorio emulador. 

---

## 11. Copias de seguridad / recuperación

- `docs/RESPALDOS_Y_RESTAURACION.md`. **Estado documentado, NO ejecutada.** No backup, no restore, no production. `gcloud firestore export/import`, `gsutil`, `firebase-tools auth:export`, `serviceAccount`, `.gitignore`. 
- `firebase.json`, `firestore.indexes`, `firestore.rules`, `storage.rules`, `functions`. 
- `RESPALDOS` recomienda `npm run check:release`, A vs B. **`npm run check:release` no re-ejecutado PROMPT 12; `npm test/build/audit/functions` sí.** 
- **Retención/anonimización no definida; no `backup probado`.** 
- **Emulador no persistencia por defecto.** 

---

## 12. Errores encontrados

| Severidad | Hallazgo | Corrección PROMPT 12 / estado |
|---|---|---|
| **P0 anterior** | `permisos:[]` no infería rol; app sin acceso. | **Corregido** `validar-claims.ts`, test. Firestore no reemplaza `rol`. |
| **Crítico** | `Familiar` no admin pero `lecturaPropia` no excluía; `Storage` no excluía. | **Corregido** `noEsFamiliar`, `rol!='Familiar'`, `familiarAutorizado`, portal. |
| **Crítico** | `auditoria` podía `write`? ya `write:false`; `PERMISOS_VALIDOS` incompleto. | `write:false`, server, `PERMISOS_VALIDOS`. |
| **Media** | `portalFamiliaresHabilitado` `.exists` `get`. | `exists(...)`. |
| **Media** | `registrarAuditoriaServer` `undefined` Firestore. | omit `undefined`. |
| **Media** | `permisosValidos` `PERMISOS`. | actualizado. |
| **Media** | docs `resultado` no existe. | docs. |
| **Media** | `compras/stock` pedido pero no módulo. | `compras-stock` no inventa; **pendiente**. |
| **Media** | `auditoria` no `auditoria.ver` `firestore`? app `auditoria.ver`, server admin. | `auditoria.ver` + `rol`. |
| **Baja** | `ConfirmDialog` `Escape` no focusable. | **No corregido**. |
| **Baja** | `residentesFamiliares` persistido? | `listarMisResidentes` deriva; `residentesFamiliares` no colección usada. |
| **Baja** | `crearUsuario` no atómico. | **No corregido**. |
| **Baja** | `registrosCuidados` no `update`. | **No corregido**, inmutable; aclaratorio nuevo. |
| **Baja** | `numeroRecibo` aleatorio. | **No corregido**. |
| **Baja** | `doc` `hoy UTC`. | **No corregido**. |
| **Baja** | `PERMISOS_POR_ROL` `Administrativo` planes. | `planes.ver`. |

---

## 13. Correcciones realizadas (PROMPT 12)

1. `validar-claims.ts` + test.
2. `core/version.ts` **1.12.0 / 30/11/2026**.
3. `CHANGELOG.md`, `docs/AUDITORIA_FINAL_PROMPT12.md`, `docs/MATRIZ_PRUEBAS_PROMPT12.md`, `docs/REGISTRO_VERSION_PROMPT12.md`, actualizado `MANUAL_USUARIO`, `DOCUMENTACION_TECNICA`, `README`, `CHECKLIST_PUBLICACION`, `RESPALDOS_Y_RESTAURACION`, `AUDITORIA_SEGURIDAD`.
4. No se modificaron producción, `firestore` real, `storage` real, no se publicó.

---

## 14. Funcionalidades terminadas (evidencia compilación/pruebas + revisión; no comercial total)

**Original** `login`, `recuperarAcceso`, `layout`, `dashboard`, `configuración`, `branding`, `usuarios`, `residentes`, `contactos`, `habitaciones`, `camas`, `personal`, `turnos`, `licencias`, `cuidados`, `medicamentos`, `administracion`, `recibos`, `informes CSV`, `control interno`, `licencia`, `ayuda`. 
**Nuevos** `novedades`, `entregas`, `incidentes`, `agenda`, `alertas`, `documental`, `portal familiar`, `notificaciones`, `auditoria`, `PIA`, `informes avanzados`. 

---

## 15. Funcionalidades pendientes / no garantizadas

- **No publicación producción.** `REEMPLAZAR`, `.firebaserc`, env, service account, reglas/índices/functions/hosting no desplegados. 
- **Backup/restauración no probado; retención; no `check:release`.** 
- **`crearUsuario` no atómico; `funciones` no E2E total; `functions` `marcarDesarrollador`.** 
- **`auditoria` `modificaciones cuidados` no porque `registrosCuidados` inmutable; `documentosAutorizados` no `registrarAcceso`; `usuarios` no trigger.** 
- **`Familiar` no clínica; no firma digital certificada; `documentosAutorizados` no adjuntos; no staff UI para responder comunicaciones/visitas en esta pasada.** 
- **No `compras`, `stock`, `pagos parciales`, `egresos económicos`, `vencimiento` administrativo completo.** 
- **No `historia clínica`, diagnósticos, tratamientos automáticos, medicación automática.** 
- **No notificaciones push; no CSP; no accesibilidad profesional; no monitorización; no real data test.** 
- `PROMPT 10` no se ve en conversación; no inventar. 

---

## 16. Conclusión

El sistema tiene arquitectura servidor segura, persistencia Firebase, roles/residencia, módulos nuevos, auditoría server-side, informes/exportaciones y versionado. **Pero no está “completamente terminado”.** Build/tests/audit/functions OK en esta pasada, `permisos:[]` corregido. **Pendientes comerciales y seguridad operativa antes de producción.**
