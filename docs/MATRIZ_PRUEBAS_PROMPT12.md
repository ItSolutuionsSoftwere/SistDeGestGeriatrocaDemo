# Matriz de pruebas — PROMPT 12

**Fecha:** 30/11/2026 · **Versión:** 1.12.0 · **Entorno:** independiente `demo-geriatrico`, datos ficticios, sin producción.  
**Resultado global PROMPT 12:** `npm test` **108/108**, `npm run build` ✅, `npm --prefix functions run build` ✅, `npm audit --audit-level=high` ✅ 0. **No COMPLETAMENTE TERMINADO.**

Estados: ✅ Verificado esta pasada; 🧪 Previo/unitario/build; 🔎 Revisión estática; ⚠️ Parcial; ❌ No verificado; ⛔ No implementado.

---

| ID | Módulo / funcionalidad | Qué se verificó | Datos ficticios | Estado | Evidencia / nota |
|---|---|---|---|---|---|
| T01 | Compilación Angular | `npm test`, `npm run build`, `npm run build:test` | N/A | ✅ | `108/108`; prod sin error; testing previo |
| T02 | Cloud Functions | `npm --prefix functions run build` | N/A | ✅ | `tsc`; **no deploy** |
| T03 | Dependencias | `npm audit --audit-level=high` | N/A | ✅ | 0 vulnerabilidades |
| T04 | `permisos:[]` | `sesionDesdeClaims` lista vacía → `permisosPorRol`; `Familiar` no; desconocidos filtrados | `permisos:[]`, `Cuidador`, `Administrador` | ✅ | `validar-claims.spec`; **PROMPT 12** |
| T05 | Login | `signInWithEmailAndPassword`, `setPersistence`, `authGuard`, `perfilDe`, `firebaseConfigured`, `sessionDesdeClaims`; login demo en emulador previo | `demo@geriatrico.test`, `Demo1234!`, `familiar@geriatrico.test` | 🧪/⚠️ | previo; **`returnUrl` no** |
| T06 | Cierre sesión | `logout`, `signOut`, `registrarAuditoria('cierre_sesion')`, clear session | N/A | ✅/🧪 | `registrarAuditoria` no swallow; **Functions no E2E total** |
| T07 | Recuperación acceso | `recuperarAcceso`, `sendPasswordResetEmail`, mensaje neutral, `auth/*`, `firebaseConfigured` | `usuario@prueba.test` | 🔎/❌ | **No email real; no E2E** |
| T08 | Sesión inválida | `activo`, `residenciaId`, `rol`, `ROLES`, `getIdTokenResult(true)`, `signOut`, invalid -> no session | `SuperUsuario`, `activo:false`, `residenciaId:''` | ✅ | `validar-claims.spec` |
| T09 | Roles | `Administrador`, `Profesional`, `Cuidador`, `Administrativo`, `Familiar`; `permisoGuard`, `rolEn`, `puede*` | `Familiar`, `Cuidador` no `planes.editar` | ✅ | `Familiar` no admin; **`permisosPorRol` no `Familiar`. |
| T10 | Permisos server | `PERMISOS_VALIDOS`, `rolValido`, `permisosValidos`, `usuarios.ver`, `auditoria.ver`, `documentos`, `planes`, etc.; `auditoria write false` | N/A | ✅/🔎 | `firestore.rules`; `functions`; **no test A/B full PROMPT12** |
| T11 | `permisos` vs `rol` | `rol` server; `permisoGuard` app; `permisosPorRol`; no `localStorage` | `permisos` desconocido, `permisos:[]` | ✅ | `validar-claims` |
| T12 | Aislamiento `residenciaId` | `lecturaPropia`, `escrituraPropia`, `actualizacionPropia`, `borradoPropio`, `esDeMiResidencia`, `confirmarResidencia`, `residenteDeMiResidencia`, `habitacion`, `personal`, `Familiar`, `portalFamiliaresHabilitado`, `familiarAutorizado` | `residencia-a`, `residencia-b`, `residencia-piloto`; `residente-demo` | 🧪/🔎 | previo A vs B; **no full runtime PROMPT12** |
| T13 | `Familiar` clínico/privado | `noEsFamiliar`, `rol!='Familiar'`, no `registrosCuidados`, no `documentosLegajo`, no `Storage`, `familiarAutorizado`, `nivelAcceso`, `documentosAutorizadosFamiliares`, `registrarAccesoDocumento` | `familiar@geriatrico.test`, `Familiar Demo`, `residente-demo` | ✅/🔎 | previo `probar-portal`; **no full runtime PROMPT12** |
| T14 | `Familiar` optional | `portalFamiliaresHabilitado`, `portalFamiliaresGuard`, `authGuard`, `/portal-familiares`, no admin | `portalFamiliaresHabilitado:true` | ✅/🧪 | `exists` fix; **no full E2E PROMPT12** |
| T15 | Portal `auth` | `registrarAuditoria` `Familiar`, `activo`, `residenciaId`; `familiarPortalActivo` | `Familiar` | ✅/🔎 | no `rolEn(['Familiar'])` |
| T16 | Firestore rules syntax | emulador "Rules updated", `reglas.spec`, `npm run build` | N/A | 🧪 | **no full `firebase deploy --only firestore`** |
| T17 | Storage rules syntax | `storage.rules`, `novedades`, `documentos`, `logo`, `rol!='Familiar'`, `request.resource`, `size`, `contentType`; `Storage unauthorized` previo durante retest | `informe.pdf`, `certificado.pdf`, image | 🧪/⚠️ | `docs/PROMPT05`; **no full PROMPT12** |
| T18 | Persistencia `residentes` | `ResidentesService`, `addDoc`, `updateDoc`, `residenciaId`, `createdBy`, `updatedBy`, `confirmarResidencia`, `registrosCuidados`, `habitacionId`, egreso; no delete | `Pérez, Juan`, `residente-demo` | 🧪 | previo; `egreso no libera cama` pendiente |
| T19 | Persistencia `habitaciones/camas` | `HabitacionesService`, `listarTodasLasCamas`, `addDoc`, `writeBatch`, `asignarResidente`, `liberarResidente`, `actualizarCama`, `capacidad` | `residente-demo`, habitación demo | 🧪/🔎 | `NaN`/`estado cama` pendiente |
| T20 | Persistencia `personal` | `PersonalService`, `turnos`, `licencias`, `listarTodosLosTurnos`, `rolInterno`, `estado`; `planes.responsables` | `Pérez, Juan`, etc | 🧪/🔎 | no full PROMPT12 |
| T21 | Persistencia `cuidados` | `CuidadosService`, `registrosCuidados`, `autorUid`, `autorNombre`, `createdAt`, `residente...`, `planId`, `planActividadId`, `origen`; no update/delete | `registro cuidado`, `evolución`, `Alimentación` | 🧪 | `modificaciones cuidados` no por inmutable |
| T22 | `medicamentos` | `indicacionesMedicacion`, `administracionesMedicacion`, `confirmado`, `administradoPor`, `confirmadoPor`, `indicacionValidaParaAdministrar`, `activa`, baja lógica, `horarios`, no cálculo | `medicamento`, `dosis`, `horarios`, `indicacionId` | 🧪/🔎 | no `resultado`, no `stock`, no firma certificada, no `correccionDe` |
| T23 | `administracion` | `cargosYPagos`, `runTransaction`, `registrarPago`, `cargoId`, `estado Pendiente`, `numeroRecibo`, `Anulado`, `creadoPor`, `updatedBy`, no delete | `cargo`, `pago`, `recibo` | 🧪/🔎 | no partial, no secuencial, no gasto |
| T24 | `novedades` `PROMPT02` | `novedades`, `entregasTurno`, `autor`, `fecha/hora`, `clasificacion`, `responsables`, `estado`, `adjuntos`, `correcciones`, `notificaciones`, no delete | `Novedad de prueba`, `familiar` no | 🧪 | `firestore.rules` `escrituraPropia` no `Familiar`; `novedades` `rol` |
| T25 | `incidentes` `PROMPT03` | `incidentes`, `codigo`, `residente`, `fecha/hora`, `lugar`, `descripcion`, `intervinientes`, `testigos`, `medidas`, `familiares`, `profesional`, `derivacion`, `seguimiento`, `estado`, `prioridad`, `correcciones`, `PDF`, notificaciones, no delete | `INC-20261130-BF60Q6`, `Caída`, `residente-demo` | 🧪 | `auditarIncidentes`; no full PROMPT12 |
| T26 | `agenda` `PROMPT04` | `actividadesAgenda`, `tipo`, `fecha/hora`, `residente`, `responsable`, `diasAnticipacion`, `estadoAlerta`, `Completada`, `Urgente`, `escaladoNivel`, `historialEscalado`, `notificaciones`, `vistas`, no delete | `Control de presión programado`, `Mañana→Tarde`, etc | 🧪 | `origenPlanId`, `planActividadId` |
| T27 | `notificaciones` | `notificaciones`, `NotificacionesService`, `crearParaIncidente`, `crearGenerica`, `modulo`, `referenciaId`, `leida`, `listarNoLeidas`, `marcarLeida`, `layout`, `notificacionesFamiliares`, `alertaVencimientoEnviada`, escalado | `INC...`, `ESC...`, `DOC...`, `notificacionesFamiliares` | 🧪 | **no FCM** |
| T28 | `documentos` `PROMPT05` | `documentosLegajo`, `adjuntos`, `historial`, `numeroVersion`, `ultimaModificacion`, `fechaCarga`, `cargadoPor`, `modificadoPor`, `fechaVencimiento`, `nivelAcceso`, `estado`, `aceptaciones`, `requiereAceptacion`, `alertaVencimientoEnviada`, `registrarAccesoDocumento`, `auditarDocumentosLegajo`, `documentosAutorizados`, no delete | `Consentimiento informado`, `Certificado`, `Confidencial`, `nivelAcceso`, `certificado.pdf` | 🧪 | `PROMPT 12` `docs`; no full PROMPT12; **no firma digital certificada** |
| T29 | `documentosAutorizadosFamiliares` | colección, `documentos.autorizados`, `nivelAcceso`, `no clinical raw`, `esStaff`, `Familiar`, `registrarAccesoDocumento` no `Familiar`, no `registrarAcceso` `documentosAutorizados` | `documentosAutorizados` | 🔎/⚠️ | **no adjuntos; no admin UI** |
| T30 | `auditoria` `PROMPT08` | `auditoria` read admin, `write:false`, `registrarAuditoria`, `registrarAuditoriaServer`, sanitiza, `serverTimestamp`, `hora`, `registroAfectado`, `camposModificados`, `antes/despues`, `onDocumentWrittenWithAuthContext`, `auditar*`, `/auditoria`, filters, `auditoria.ver`, `PERMISOS_VALIDOS`, no common writes | eventos ficticios | 🧪 | `PROMPT 08`; **not full `funciones` E2E PROMPT12**; `registrosCuidados` no update |
| T31 | `registrarAuditoria` session | `inicio_sesion`, `cierre_sesion`, `AuthService.login`, `AuthService.logout`, `onAuthStateChanged` not duplicate, no `usuario` payload, `activo`, `residenciaId`, `uid`, no swallow | `demo@...` | 🧪 | `AuthService`; **`functions` not running in app test** |
| T32 | `auditoria` filtros | `texto`, `accion`, `entidad`, `usuario`, `desde`, `hasta`, `limpiar`, `orderBy`, `app-state-view` | N/A | ✅ | `/auditoria` |
| T33 | `registrarAccesoDocumento` | `documentosLegajo`, `residencia`, `Familiar`, `Confidencial`, `nivelAcceso`, `documento.accedido`, no content return, `documentos.ver` app | `id`, `Confidencial` | 🧪/🔎 | `DocumentalService.registrarAcceso` `verDetalle`; **functions not full E2E** |
| T34 | PIA `PROMPT09` | `planesAtencion`, `residente`, `objetivos`, `actividades`, `frecuencia`, `responsables`, `profesional`, `observaciones`, `seguimiento`, `fechaRevision`, `historial`, `numeroVersion`, `validadoPor`, `rol`, `planes.*`, `auditarPlanesAtencion`, `origenPlanId`, `planActividadId`, `planId`, `cumplimiento`, no delete, no diagnostics/treatments | `objetivos`, `actividades`, `residente-demo`, `Pérez...` | 🧪/🔎 | no full runtime PROMPT12 |
| T35 | PIA agenda/cuidados | `generarTareasAgenda`, `agenda`, `registrarCumplimiento`, `registrosCuidados`, `CuidadosService`, `cumplimiento`, `tareasCompletadas` | `[Plan]`, `Cumplimiento`, `origen='plan-atencion'` | 🧪/🔎 | no full runtime |
| T36 | Dashboard `PROMPT07` | indicadores, `agenda`, `documentos`, `incidentes`, `visitas`, `personal`, `camas`, `cargos`, `medicacion`, filters `periodo`, `sector`, `setInterval`, `ngOnDestroy`, `tienePermiso`, `Familiar`, `@if`, no sensitive | `sector`, `hoy/semana/mes/todo`, `Residente` | 🧪 | no physical; `sector` no field |
| T37 | Informes `PROMPT11` | `TipoInforme`, `opciones`, filters, `reportes.ver`, permissions, `documentos`, `Familiar`, `aCsv`, `aExcel`, `jsPDF`, metadata, `logo`, `residencia`, `usuario`, `generado`, `periodo`, `nombreSistema`, `compras-stock`, `monto`, `app-state-view`, `URL.revokeObjectURL`, no `exceljs` | `informe`, `logo`, `residencia`, `usuario` | ✅/🧪 | **not full E2E download PROMPT12; no `compras/stock`.** |
| T38 | CSV | `aCsv`, BOM, `;`, quotes, anti injection `=+\-@`, `aCsv` metadata; `escaparCsv` test | `=SUM`, `Pérez "Ana"` | ✅ | `informe.model.spec` |
| T39 | Excel | `aExcel`, SpreadsheetML, XML escape, `.xls`, `application/vnd.ms-excel`, metadata | N/A | ✅/🧪 | no external dep; no `xlsx` true package |
| T40 | PDF | `jsPDF`, `construirIncidentePdf`, `construirInformePdf`, `construirIncidente`, `logo`, `addImage`, `splitTextToSize`, `addPage`, `save`, `escapar`, `ACLARACION`, `DISCLAIMER`; `nombre`, `periodo`, `usuario`, `generado` | `incidente-...pdf`, `informe...pdf`, `horas...pdf` | 🧪 | no full E2E PROMPT12; `docs/PROMPT09` no PIA PDF |
| T41 | `documentos` no firma | `aceptaciones`, `conformidad`, `requiereAceptacion`, `registrarAceptacion`, `DISCLAIMER_ACEPTACION`, `AVISO`, **no `firma digital certificada`** | `Conformidad`, `Aceptación` | ✅ | `docs` |
| T42 | `portalFamiliares` docs | `documentosAutorizadosFamiliares`, `documentos.autorizados`, `nivelAcceso`, `no raw`, `Familiar`, `no `documentosLegajo``, `notificaciones`, `comunicaciones`, `visitas`, `tramites`, `revocacion` | `Familiar Demo` | 🔎/🧪 | no staff response UI full |
| T43 | `revocacion` | `estado Revocada`, `revocadoPor`, `motivoRevocacion`, `updatedAt`, `familiarAutorizado estado==Activo`, `revokeRefreshTokens`? `Familiar` revocar `autorizaciones`, `listarMisAutorizaciones` filters `Activa`, `app permiso` | `Revocada`, `motivo` | 🧪/🔎 | `revocarAutorizacion`; `marcarDesarrollador` `revokeRefreshTokens`; no full `revocacion token` `Familiar` PROMPT12 |
| T44 | `Familiar` `auth` | `revokeRefreshTokens` not called `revocarAutorizacion` `Familiar`? `familiarAutorizado` server rule; `revocar` `updateDoc`. **Rule immediate**; token `Familiar` no admin. | N/A | ⚠️ | **`Familiar` token no `revokeRefreshTokens` on revocation; server rule blocks `familiarAutorizado`, no raw; pending hardening** |
| T45 | Botones | `type=button`, `type=submit`, `routerLink`, `(click)`, `[disabled]`, `guardando`, `confirm-dialog`, `app-state-view`, `aria-label`, `cerrar`, `limpiar`, `exportar`, `revocar`, `validar`, `escalar`, `reactivar` | N/A | 🔎/⚠️ | no full automated click all; `ConfirmDialog` `Escape` pending |
| T46 | Formularios | `ReactiveForms`, `Validators`, `markAllAsTouched`, `form.invalid`, `error`, `guardando`, `reset`, `CANCELAR`, `app-state-view`, model `validar*`, `Firestore rules`, no silent | `invalid`, `required`, `email`, `minLength`, `pattern`, `max`, `motivo` | 🧪/🔎 | no professional form-test full; `objetivosTexto`, `intervinientes` etc |
| T47 | Persistencia | `addDoc`, `setDoc`, `updateDoc`, `getDoc`, `getDocs`, `query`, `where`, `orderBy`, `writeBatch`, `runTransaction`, `serverTimestamp`, `FieldValue`, `admin`, `httpsCallable`, `registrosCuidados`, no `localStorage` authority, `confirmarResidencia`, `no delete` | N/A | ✅/🔎 | not `onSnapshot` app; no full E2E PROMPT12 |
| T48 | Rendimiento | `lazy-loaded`, `standalone`, `Promise.all`, `cargando`, `ngOnDestroy`, `setInterval`, `orderBy`, `indexes`, `no unnecessary` `Promise.all` `reportes`, `documentos`, `no `onSnapshot`; `app-state-view`, `orderBy`, `auditar`, `no `onDocumentRead`, `registrarAcceso`. | N/A | 🔎/⚠️ | `getDocs` no `limit`, `Promise.all` `reportes`, `CSV/PDF`, `documentos`, `auditoria`, `documentos`, no monitoring |
| T49 | `firestore.indexes` | `documentosLegajo`, `auditoria`, `orderBy`, `where`, no composite `documentosFamiliares`, `solicitudes`, `registrosCuidados`, `notificaciones`, `Familiar`. | N/A | ✅/🔎 | no full index scan performance test |
| T50 | Consola | no app errors pantallas; transitorio `accounts:lookup` 400; `Storage unauthorized` during retest; no app errors after restart | N/A | ⚠️ | not physical; no `window.onerror` app; `error` signals |
| T51 | Diseño adaptable | `@media`, `minmax`, `overflow-x`, `flex-wrap`, `sidebar`, `menu`, `CSS`; `PC`, `notebook`, `tablet`, `app-state`, `aria`; `logo`. | N/A | 🔎/❌ | no device/physical/E2E, no mobile phone requirement but responsive |
| T52 | `confirm-dialog` | `role=dialog`, `aria-modal`, `app-confirm`, `cancelar`, `aceptar`, `Escape`, `menu`, no `focus trap`. | N/A | ⚠️ | `(keydown.escape)` on `<div>` no `tabindex`; no focus trap; **pending** |
| T53 | `cuidados` no update | `registrosCuidados allow update/delete false`; manual says aclaratorio; `auditarCuidados` if update; `origen`. | N/A | ⚠️ | no UI `correccionDe`, no `update`. |
| T54 | `medicamentos` `resultado` | `AdministracionMedicacion` no `resultado`; docs updated. | N/A | ⛔/🔎 | no add. |
| T55 | `camas` consistencia | `estado` + `residenteId`, `actualizarCama`, `asignar`, `liberar`, `egreso` not unified, `cambio` not blocked beyond roles/residence. | N/A | ⚠️ | no full `egreso no libera cama`; no `NaN` sanitize? `Number`. |
| T56 | `auditoria` `cuidados` | `auditarCuidados`, but no update because `registrosCuidados` inmutable. | N/A | ⚠️ | PROMPT 08 `modificaciones cuidados` partial. |
| T57 | `auditoria` `usuarios` | `actualizarUsuario` `antes/despues`, `registrarAuditoriaServer`, `cambio_permisos`, `crearUsuarioIT`, `marcarDesarrollador`, no trigger `usuarios`, `revokeRefreshTokens`. | N/A | 🧪/🔎 | no full `funciones`. |
| T58 | `auditoria` `documentos` | `auditarDocumentosLegajo`, `registrarAccesoDocumento`, `documento.create/update/delete`, `documento.accedido`, `historial`; `documentosAutorizados` no `registrarAcceso`. | N/A | 🧪/⚠️ | no full. |
| T59 | `criticas server` | `firestore.rules`, `storage.rules`, `functions`, `Admin SDK`, `contexto`, `rol`, `residencia`, `licencia`, `revoke`, `transacciones`, `auditoria`, `no write`, `no read raw`, `PERMISOS`. | N/A | ✅/🔎 | `crearUsuario` no atómico; `cama` no `runTransaction`; `documentos` app + server; no `runTransaction` `registros`. |
| T60 | Backup restauración | `docs/RESPALDOS`, `gcloud`, `gsutil`, `auth:export`, `firestore.indexes`, `firestore.rules`, `storage.rules`, `functions`, `check:release`, `.gitignore`, no execution. | N/A | 🔎/❌ | **NOT TESTED**; no production backup; no retention. |
| T61 | CSP/seguridad | `firebase.json` headers, `nosniff`, `X-Frame`, `Referrer`, `Permissions`, `COOP`, `cache`, `firebaseConfigured`, `REEMPLAZAR`, no `CSP`; `Familiar`. | N/A | ⚠️ | CSP not validated, no production. |
| T62 | `npm run check:release` | script `npm run build && npm test -- --watch=false && npm audit`, recommended `RESPALDOS`. | N/A | ❌ | Not executed PROMPT12; individual `build/test/audit` executed. |
| T63 | `PROMPT 10` | No instruction seen. | N/A | N/A | no invent. |
| T64 | `compras` `stock` | No service/rules/model; `compras-stock` no data. | N/A | ⛔ | no production. |
| T65 | `producción` | No `.firebaserc`, `REEMPLAZAR`, no `firebase deploy`, no real Firebase, no real data. | N/A | ✅/🔎 | not complete commercial. |

---

## Comandos independientes sugeridos (no ejecutar producción)

```bash
git status
npm test -- --watch=false
npm run build
npm --prefix functions run build
npm audit --audit-level=high

# Emuladores independientes, sin datos reales:
npx firebase-tools emulators:start --only auth,firestore,storage,functions --project demo-geriatrico
# Sembrar SOLO datos ficticios residencia-a/residencia-b, usuarios demo, residente ficticio.
npm run serve:test
```

**No usar proyecto real, no importar backups reales, no `firestore import` producción, no service account real, no datos clínicos reales.** Reglas/índices/functions se validan en emulador; **backup/restauración en proyecto desechable con autorización.**
