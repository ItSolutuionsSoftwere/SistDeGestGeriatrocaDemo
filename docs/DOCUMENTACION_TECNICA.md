# Documentación técnica — versión 1.12.0 (PROMPT 12)

## Arquitectura

- Angular 22, standalone components y rutas lazy-loaded.
- Firebase JS SDK 13 directo (Authentication, Firestore, Storage, Functions). **No se usa AngularFire**: la versión compatible con Angular 22 del paquete oficial aún no cubre el stack elegido.
- CSS propio, sin CoreUI. Layout responsive con sidebar colapsable.
- Estado de sesión en `signal`, construido **solo** desde custom claims del token de Firebase Auth.
- Autoridad en servidor: reglas de Firestore/Storage + Cloud Functions. Los guards y servicios son defensa en profundidad, no autoridad.

## Estructura relevante

```
src/app/
  core/
    auth/          login, AuthService, guard de sesión, validación de claims
    firestore/     helper confirmarResidencia()
    permissions/   catálogo de permisos y matriz por rol
    models/        tipos de datos
    services/      configuración institucional
    seguridad/     pruebas de aislamiento e invariantes de reglas
  features/
    dashboard/ configuracion/ usuarios/ residentes/ habitaciones/
    personal/ cuidados/ medicamentos/ administracion/ informes/
    novedades/ incidentes/ agenda/ documental/ portal-familiares/ auditoria/ planes-atencion/
  shared/components/  state-view, confirm-dialog, search-field
  layout/            shell responsive
  firebase.ts        inicialización y conexión a emuladores
src/environments/       development, test, production, local.example
functions/src/index.ts  alta/edición de usuarios con claims
```

## Modelo de datos (colecciones Firestore)

Todas las colecciones llevan `residenciaId` excepto `residencias`, cuyo documento usa el mismo valor como ID **y** campo (obligatorio para las reglas reforzadas).

| Colección | Contenido principal | Regla crítica |
|---|---|---|
| `residencias/{residenciaId}` | Nombre, contacto, logo, parámetros, activo | Solo lectura/escritura de la propia residencia |
| `usuarios/{uid}` | Perfil, `residenciaId`, rol, permisos, activo | Solo se lee el perfil de la misma residencia, aunque se conozca el UID |
| `residentes/{id}` | Datos mínimos, estado, ingreso/egreso | Edición/borrado exigen propiedad anterior y nueva |
| `contactos/{id}` | Responsables del residente | Vinculados al residente de la residencia |
| `habitaciones/{id}` | Número, capacidad, estado | Igual validación de propiedad |
| `camas/{id}` | Habitación, estado, residente actual | Asignación atómica con `writeBatch`, valida residente destino |
| `personal/{id}` | Datos laborales, rol interno, estado | Turnos y licencias validan el padre |
| `registrosCuidados/{id}` | Tipo, turno, observación, fecha, autor | `autorUid == request.auth.uid`; sin update/delete |
| `indicacionesMedicacion/{id}` | Residente, fármaco, dosis, vía, horario, profesional | Inmutable salvo baja lógica (`activa: false`) |
| `administracionesMedicacion/{id}` | Indicación, fecha, resultado, administrador, confirmante | Exige `confirmado`, `confirmadoPor`, `administradoPorUid` e indicación activa de la residencia |
| `cargosYPagos/{id}` | Residente, concepto, importe, vencimiento, estado | Updates solo de `estado`, `updatedBy`, `updatedAt`; pagos vinculan cargo pendiente propio |
| `auditoria/{id}` | `usuario`, `usuarioNombre`, `usuarioEmail`, `accion`, `entidad`, `referencia`, `registroAfectado`, `fecha`, `hora`, `antes`, `despues`, `camposModificados`, `origen` | **`write: if false`; read admin.** server-side `registrarAuditoria`, `registrarAccesoDocumento`, `registrarAuditoriaServer`, `auditar*`. sanitized. |
| `novedades/{id}` / `entregasTurno/{id}` | Libro de novedades, responsables, estado, adjuntos, correcciones; entrega/recepción | `novedades.*`, `turnos.*`, residencia, no delete, historial |
| `incidentes/{id}` | Caídas, emergencias, prioridad, medidas, derivación, seguimiento, correcciones | `incidentes.*`, no delete, `auditarIncidentes`, PDF |
| `actividadesAgenda/{id}` | Agenda, alertas, responsables, completado, escalado | `agenda.*`, `origenPlanId`, `planActividadId`, no delete |
| `documentosLegajo/{id}` / `documentosAutorizadosFamiliares/{id}` | Documentación, adjuntos, acceso, vencimiento, aceptación, historial, nivel | `documentos.*`, no delete, `registrarAccesoDocumento`, `nivelAcceso`, `Familiar` raw bloqueado; **no firma digital certificada** |
| `notificaciones/{id}` / `notificacionesFamiliares/{id}` | Notificaciones internas | `no FCM`; `leida`, roles |
| `autorizacionesFamiliares/{id}` / `solicitudesVisitas` / `comunicacionesFamiliares` / `solicitudesAdministrativasFamiliares` | Portal familiar | `Familiar`, `portalFamiliaresHabilitado`, `familiarAutorizado`, `nivelAcceso`, no clínica raw |
| `planesAtencion/{id}` | PIA | `planes.*`, profesional, validado, historial, no delete, no diagnóstico/tratamiento automático |
| `horasDesarrollo/{id}` | Proyecto, fecha, horarios, módulo, actividad, descripción, horas/minutos, estado, autor | Solo personal IT (`itSolutions: true`); `residenciaId` y `autorUid` del claim; borrado permitido solo a IT |
| `configuracionDesarrollo/referencia` | Valor de referencia por hora, moneda, auditoría | Lectura/escritura exclusiva de personal IT |
| `licencias/{residenciaId}` | Modalidad demo/final, fechas de demo, activación | Lectura del cliente; creación/renovación solo IT; la activación final la hace una Cloud Function |
| `credencialesLicencia/{usuario}` | Usuario, salt, hash, estado y residencia permitida | Lectura/escritura exclusiva de personal IT; password hasheada con scrypt |

## Claims y permisos

Claims esperados: `residenciaId` (string no vacío), `rol` (`Administrador`, `Profesional`, `Cuidador`, `Administrativo`, `Familiar`), `activo: true`, `permisos` opcional (si falta **o `[]`** se infiere del rol; `Familiar` no infiere panel) e `itSolutions: true` solo para personal interno de IT Solutions. Los clientes nunca reciben este último claim, por lo que no pueden ver *Configuración → Control interno* ni leer `horasDesarrollo`.

`sesionDesdeClaims()` rechaza sesiones inválidas, filtra permisos contra el catálogo `TODOS` y nunca lee autoridad de `localStorage`. `permisosPorRol()` define los defaults; un claim explícito no vacío puede reducir pero no introducir permisos desconocidos. `permisos:[]` no revoca todo.

El módulo `features/control-interno` vive dentro de Configuración como tercera pestaña y no agrega rutas propias. `horas-desarrollo.model.ts` contiene cálculos puros (duración, totales, filtros, estimativo y duplicados); `horas-desarrollo.service.ts` concentra el CRUD y el cronómetro en Firestore; `horas-desarrollo.pdf.ts` genera el informe con `jspdf`. El cronómetro persiste `cronometroInicioMs`, `cronometroAcumuladoMs` y `cronometroPausado` en el propio registro, por lo que una recarga no pierde el estado. Las operaciones de iniciar/pausar/reanudar/finalizar usan transacciones y un centinela en `configuracionDesarrollo/cronometro` para impedir dos tareas activas o cálculos sobre snapshots obsoletos. El valor económico es solo informativo: nunca se escriben colecciones de administración, ventas ni caja.

## Reglas de seguridad

- `actualizacionPropia()` exige `resource.data.residenciaId == claim` **y** `request.resource.data.residenciaId == claim`.
- `borradoPropio()` exige propiedad del documento existente.
- Helpers de integridad: `residenteDeMiResidencia()`, `habitacionDeMiResidencia()`, `personalDeMiResidencia()`, `indicacionValidaParaAdministrar()`, `cargoReferenciadoValido()`.
- `residentes` valida `habitacionId` también en `create`, no solo en `update`, para impedir referencias cruzadas entre residencias.
- `licenciaPermiteEscritura()` lee `licencias/{residenciaId}`: permite si no hay documento, si la modalidad es `final`, si no hay `demoHasta` o si `request.time < demoHasta`. Las escrituras del cliente quedan bloqueadas al vencer la demo; la lectura y las colecciones internas de IT no se afectan.
- Storage: ruta `residencias/{residenciaId}/{...}` debe coincidir con el claim; **`rol != 'Familiar'`**; altas `request.resource`, `size`, `contentType`. Logo `image/*` <5 MB; adjuntos `documentos`/`novedades` `image/*` + `application/pdf` <10 MB; borrado solo `Administrador`.

Las reglas están cubiertas por pruebas estáticas (`reglas.spec.ts`) y fueron compiladas y ejercidas en los emuladores locales (incluido el rechazo 403 a un administrador de cliente que intenta leer `horasDesarrollo`).

## Cloud Functions

`crearUsuario` y `actualizarUsuario`:

- Toman `residenciaId` del claim del administrador que llama, nunca del payload.
- Validan rol contra catálogo y permisos contra `PERMISOS_VALIDOS`.
- Impiden auto-desactivación y auto-democión de administrador.
- Tras cambiar claims llaman a `revokeRefreshTokens(uid)` para que la baja o el cambio de rol surta efecto inmediato, y conservan el claim interno `itSolutions` sin permitir que la UI lo otorgue.
- `crearCredencialLicencia` (solo IT) guarda usuario, salt y hash `scrypt` de la contraseña; nunca guarda la contraseña en claro.
- `activarLicencia` valida la credencial con `timingSafeEqual`, marca la credencial como usada y escribe `licencias/{residenciaId}` en modalidad `final` dentro de una transacción, sin tocar las colecciones del cliente.
- Escriben evento en `auditoria`.

Pendiente conocido: `crearUsuario` crea el usuario en Auth antes de escribir el perfil; si falla la escritura posterior podría quedar un usuario sin perfil. No se agregó borrado automático para evitar operaciones destructivas no autorizadas.

## Entornos

| Configuración | Archivo | Uso | Emuladores |
|---|---|---|---|
| `development` (default) | `environment.ts` / `environment.development.ts` | `npm start` | No |
| `testing` | `environment.emuladores.ts` | `npm run serve:test`, `npm run build:test` | Sí |
| `local` | `environment.local.ts` (ignorado) | `npm run serve:local` con proyecto de desarrollo real | No |
| `production` | `environment.production.ts` | `npm run build:prod` | No |

Todos los valores versionados son `REEMPLAZAR_*`, excepto el entorno de emuladores, que usa el proyecto ficticio `demo-geriatrico` (prefijo `demo-`: Firebase CLI nunca lo trata como proyecto real). `.firebaserc` y `serviceAccount*.json` están ignorados. `firebase.json` define emuladores Auth 9099, Functions 5001, Firestore 8080, Hosting 5000 y Storage 9199.

## Identidad visual

- `public/branding.json` aporta valores públicos iniciales sin datos clínicos ni autenticación; `logoUrl` queda vacío a propósito. Mientras no haya imagen, el sidebar y el panel de Configuración muestran una marca textual acorde al tema: **IT** arriba y **Solutions - Software** debajo. **La pantalla de login es genérica y no muestra ni el nombre ni el logo de la residencia**, según el requerimiento final.
- Después del login, `ConfiguraciónService` lee `residencias/{residenciaId}` y aplica nombre del sistema, saludos de mañana/tarde/noche, nombre de la institución, razón social, sitio web, subtítulo, teléfono, email, dirección, persona de contacto y logo a `BrandingService` (signal global). `Layout.ngOnInit()` dispara esa lectura, por lo que el sidebar, el encabezado, el saludo del dashboard y el panel *Datos de la institución* de Configuración reflejan los datos apenas se inicia sesión. Dicho panel es de solo lectura y vive en la pestaña *Datos de la residencia*, arriba del formulario.
- El logo se sube con `ConfiguracionService.subirLogo()` a `residencias/{residenciaId}/logo-*.{ext}` de Storage (máximo 5 MB, solo imágenes); la ruta la fija el claim y el formulario solo guarda la URL devuelta. `urlSitioWeb` normaliza la web cargada agregando `https://` cuando falta el protocolo.
- El dashboard calcula la hora local con un `setInterval` de 1 segundo (se limpia en `ngOnDestroy`) y el saludo con `saludoPorHora(hora, personalizados)` (5–11 mañana, 12–19 tarde, resto noche). Los tres textos son editables en Configuración y se guardan en Firestore; si están vacíos se usa `SALUDOS_DEFECTO` de `features/dashboard/saludo.ts`. El saludo muestra el nombre de la empresa: razón social si existe, si no el nombre de la institución. El nombre del sistema también es editable, con fallback `NOMBRE_SISTEMA_DEFECTO`.
- Los botones de acción comparten los tokens `--accion-relleno`, `--accion-borde`, `--accion-sombra` y `--accion-sombra-hover` definidos en `styles.css`, con el mismo degradado terracota, radio de 10 px y elevación al pasar el mouse. Se aplican a los accesos rápidos del dashboard, a `button.primario` de los módulos, al guardado de Configuración, a *Exportar CSV* y al diálogo de confirmación.
- En Configuración, todo el logo vive en un único bloque *Logo de la institución*: *Examinar* y el logo del panel *Datos de la institución* (ambos con `logoInput.click()`) disparan un input de archivo oculto, mientras *Quitar imagen* limpia `logoUrl`/`logoPath` para volver a la marca textual. No hay un segundo bloque de vista previa dentro del formulario. `ConfiguracionService.subirLogo()` sube la imagen a Storage y el formulario guarda la URL devuelta; `BrandingService.aplicar()` acepta el valor vacío, por lo que el cambio se refleja en el sidebar y en el encabezado apenas se guarda.
- La versión y su fecha de registro se definen una sola vez en `src/app/core/version.ts` (`VERSION_SISTEMA` y `FECHA_VERSION_SISTEMA`). Se muestran en el panel *Versión actual del sistema* de Configuración, en el pie del sidebar, en el encabezado, en el panel de bienvenida del dashboard y en el primer registro de `NOVEDADES` de Ayuda, para que nunca se desincronicen.
- El sidebar ubica **Configuración** entre Ayuda y Usuarios. La gestión de usuarios quedó integrada como pestaña *Usuarios y permisos* dentro de Configuración (`?seccion=usuarios`); la subopción del menú aparece solo con el permiso `usuarios.ver`. La ruta `/usuarios` se conserva para accesos directos, pero ya no figura como ítem principal. *Cerrar sesión* está al pie del sidebar y también en el encabezado.
- El login toma como referencia visual una tarjeta dividida sobre un degradado suave con formas orgánicas. Conserva los textos de la imagen de referencia (Solutions Software, "Bienvenido", "Acceso seguro para usuarios autorizados") y suma el bloque en negrita *Sistema de gestión y administración para residencias geriátricas* con el subtítulo *Gestión integral del cuidado para el adulto mayor*, junto a las utilidades del sistema. No muestra el logo ni el nombre de la residencia: eso queda solo dentro de la sesión. La paleta se adaptó a la identidad cálida del MVP.
- La carga de logo usa Storage en `residencias/{residenciaId}/logo-*.{ext}`; la ruta la fija el claim, no el formulario. Las reglas limitan el archivo a 5 MB y la UI valida que sea imagen.
- `public/branding/logo.svg`, `logo-hd.jpg` y `logo-hd.png` se conservan como recursos opcionales, pero **no se cargan por defecto**: el demo arranca con la marca textual y el responsable puede cargar su imagen desde Configuración.
- Hay un **único tema cálido** aplicado a login, layout, dashboard y todos los módulos mediante variables CSS: terracota `#a34c33`, crema `#fdf5ea` y textos marrones. No hay selector de tema ni modo oscuro. Los componentes conservan contraste ≥ 4.5 para texto/botones principales.
- La autoridad de la sesión sigue siendo Firebase/claims: no se guarda ninguna preferencia visual en `localStorage`.

## Scripts

```
npm start           desarrollo
npm run build       build de producción (usa environment.production.ts)
npm run build:dev   build Development
npm run build:test  build Testing (emuladores)
npm run build:local build con environment.local.ts
npm test            pruebas en modo watch
npm test -- --watch=false  pruebas de una sola ejecución
npm run check:release      build + pruebas + audit
```

## Índices

`firestore.indexes.json` **no está vacío**: índices `documentosLegajo(residenciaId,nivelAcceso)`, `auditoria(residenciaId,fecha DESC)`. Resto filtra en memoria; `getDocs` sin `limit` es pendiente; `orderBy` requiere índice.

## Hosting, logs y rendimiento

- `firebase.json` incluye rewrites SPA y headers `no-cache` para `index.html`, cache inmutable para assets y headers de seguridad básicos (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`).
- CSP restrictivo: pendiente de validar en staging contra Firebase Auth/Firestore/Storage y Google Fonts. No se aplicó un policy que pudiera bloquear el login sin prueba real.
- Rutas lazy-loaded y presupuesto de build (warning 900 kB / error 1.5 MB). Build actual sin advertencias.
- Logs de auditoría `auditoria`, `write:false`, `/auditoria`, `registrarAuditoria`, `registrarAccesoDocumento`, `auditar*`, `antes/despues`, `hora`, `registroAfectado`. **`registrosCuidados` inmutable; no update.** `modificaciones cuidados` trigger si ocurre. **No full E2E Functions PROMPT12.**
- Monitoreo de errores/rendimiento: no configurado; revisar en la piloto antes de publicar.

## Accesibilidad y responsive

- Componentes con `aria-label` en búsqueda, diálogo `role="dialog"`/`aria-modal`, botones con texto y estados de carga/error/vacío uniformes.
- Layout con sidebar colapsable y contenedores fluidos.
- **Pendiente de validar en equipo real**: navegación por teclado completa, lector de pantalla, contraste y tablas anchas en móvil.

## Backups

Estrategia y comandos (no ejecutados) en `docs/RESPALDOS_Y_RESTAURACION.md`. **No existe backup probado ni política de retención definida. PROMPT 12 no crea backups ni restaura.**

## Estado de verificación

- `npm run build` ✅
- `npm test -- --watch=false` ✅ **108/108** (26 archivos)
- `npm audit --audit-level=high` ✅ 0 vulnerabilidades
- `functions npm run build` ✅
- Reglas en emulador, A vs B runtime, backup/restauración, CSP y accesibilidad: ⚠️ pendientes
