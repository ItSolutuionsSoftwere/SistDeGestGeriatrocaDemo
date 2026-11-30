# Producto final — preparación comercial

**Versión:** 1.12.0 · 30/11/2026. **No es una publicación.** No se usó Firebase real ni datos clínicos reales.

## Estado honesto

- **Código:** Angular build + tests + `functions` + reglas + documentación.
- **No `100%` garantizado.** Pendientes `docs/AUDITORIA_FINAL_PROMPT12.md`, `docs/MATRIZ_PRUEBAS_PROMPT12.md`.
- **No `compras/stock`.** No `FCM`. No `CSP` prod. No `CSP`. No `firma digital certificada`. No `historia clínica` completa. No `backup` probado. No `P-III`. `registrosCuidados` inmutable. `crearUsuario` no atómico. `camas` pendiente. `permisos`. `CSP`. `accessibility`. `performance`. 

## Modo final, sin demo por defecto

- `LICENCIA_FINAL` `modalidad:'final'`.
- Si **no existe** `licencias/{residenciaId}`, `LicenciaService` devuelve **final** (no `LICENCIA_DEMO`).
- `licenciaPermiteEscritura` server: si no hay doc permite; si `final` permite; `demo` solo por decisión explícita; `Familiar` no.
- Banner `Versión demo` se muestra **solo si `modalidad==='demo'`**; no aparece en final.
- `CONTROL_INTERNO` puede iniciar demo IT, pero **no es modo por defecto**. `PRODUCTO FINAL` no depende de ello.
- No `demo@` users creados por `tools/deploy-real.js`. **No credenciales fijas.**

## Producción real (no ejecutado)

1. **Proyecto Firebase separado.** No `demo-`. Auth email/contraseña, Firestore, Storage, Functions; Blaze si `functions`; service account sin versionar; no `REEMPLAZAR`.
2. **Backup verificado** `docs/RESPALDOS_Y_RESTAURACION.md`: `FIRESTORE_BACKUP`, `STORAGE_BACKUP`, `AUTH_BACKUP`, `CONFIRM_BACKUP_VERIFIED=1`; restauración probada en proyecto desechable; no `prod` import.
3. **Env** `src/environments/environment.production.ts` `production:true`, `useEmulators:false`, `firebase` reales. `.firebaserc`. `firebaseConfigured` rechaza vacío/`REEMPLAZAR`.
4. **Reglas** `firestore.rules`, `storage.rules`, `firestore.indexes.json`, `functions`. `auditoria` write false. `rol`, `residenciaId`, `activo`, `permisos`, `Familiar`.
5. **Validación** `npm run check:release`, que ejecuta `build`, `test`, `audit`, `functions`, **`check:final`**. `npm run check:final` separado. `npm run build`.
6. **Crear admin** server `crearUsuario`, no `Demo1234!`, `rol Administrador`, `activo`, `residenciaId`, `permisos:[]`→`TODOS`, propio password; `revokeRefreshTokens`; `registrarAuditoria`; `revoke`. `usuarios`. **Admin inicial emulador/final documentado: `USUARIO Greriatrico.Admin.its` · `Contraseña Geriatrico2026`** (alias `@geriatrico.test` interno `usuarios.usuario`, claim `usuario`); **no `demo`**; password no en Firestore; **cambiar inmediatamente**. Admin puede `usuario`/`email`/`password` propio/otros, `nombre`, `rol`, `permisos`, `activo`, `eliminarUsuario` otros server-side `auditoria`. Manual destacado `docs/MANUAL_USUARIO.md` + Ayuda.
7. **Config institución** `/configuracion`, `nombre`, `nombreCompletoAdministrador`, `razonSocial`, `nombreSistema`, `subtitulo`, `sitio`, `telefono`, `email`, `direccion`, `contacto`, `logo`, `portal`, `persistencia Firestore`, `Storage`.
8. **Deploy** solo con autorización y `CONFIRM_PRODUCTION=<projectId>`, `CONFIRM_BACKUP_VERIFIED=1`, `... node tools/deploy-real.js <service-account>`. No publica sin; no crea demo; `firestore:rules,indexes,storage,functions,hosting`; `check-final`.
9. **Post humo** login, `crearUsuario`, `actualizarUsuario`, `registrarAuditoria`, `registrarAccesoDocumento`, `auditoria`, `Familiar`, `aislamiento A/B`, `revocacion`, `logo`, `notificaciones`, `PDF/Excel/CSV`, `backup`. 

## Notificación
Campana `notificaciones-btn` `color: var(--primario-oscuro)`, `background var(--superficie-clara)`, `border var(--borde-control)`; contador `var(--primario-oscuro)`; `aria-expanded`, `aria-label`. `notificaciones-panel`. No `push`.
