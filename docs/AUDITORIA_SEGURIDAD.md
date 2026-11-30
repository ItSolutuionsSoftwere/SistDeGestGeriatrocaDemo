# Auditoría de seguridad y pruebas — PROMPT 4

Fecha: 2026-11-28. Alcance: MVP completo (módulos 1 a 8), reglas de Firestore/Storage, Cloud Functions, login, sesión, permisos, aislamiento multi-residencia, CRUD, validaciones, consultas, archivos y reportes.

**No se borraron datos, no se publicó nada y no se modificó el proyecto original de órdenes de trabajo.**

## Matriz de pruebas

| Prueba | Resultado | Evidencia | Error detectado | Corrección |
|---|---|---|---|---|
| Login con Firebase Auth, persistencia y logout | ✅ Automático + revisión de código | `src/app/core/auth/auth.service.ts`, `src/app/core/auth/login/login.component.ts` | El checkbox “Recordar credenciales” no hacía nada | `setPersistence` con `browserLocalPersistence` / `browserSessionPersistence` según el checkbox |
| Recuperación de contraseña | ✅ Implementado; envío real pendiente de Firebase | `AuthService.recuperarAcceso()`, `login.component.html` | El enlace era un `href="#"` inactivo | Flujo de recuperación con `sendPasswordResetEmail` y mensaje neutral |
| Sesión desde custom claims | ✅ 4 pruebas | `src/app/core/auth/validar-claims.spec.ts` | Se aceptaban usuarios inactivos/sin rol con rol por defecto | `sesionDesdeClaims()` exige `activo`, `residenciaId` y rol válido; filtra permisos desconocidos |
| Roles y permisos de UI | ✅ 6 pruebas previas + revisión | `src/app/core/permissions/permisos.spec.ts`, `permiso.guard.ts` | — | Guards por permiso en todas las rutas; dashboard consume solo datos permitidos |
| Aislamiento de lectura entre residencias | ✅ Reglas + 7 pruebas de servicio | `firestore.rules`, `src/app/core/seguridad/aislamiento.spec.ts` | Un usuario podía leer `usuarios/{uid}` de otra residencia si conocía el UID | La regla exige `resource.data.residenciaId == residenciaDelUsuario()` |
| Intento de “adoptar” un documento ajeno cambiando `residenciaId` | ✅ Reglas + pruebas estáticas | `actualizacionPropia()` en `firestore.rules`, `reglas.spec.ts` | Las actualizaciones solo validaban el documento nuevo | Toda actualización exige residencia anterior **y** nueva; los servicios también verifican antes de escribir |
| Edición/borrado de residentes, contactos, habitaciones, camas, personal, turnos y licencias de otra residencia | ✅ 7 pruebas de servicio | `aislamiento.spec.ts`, `confirmarResidencia()` | Los servicios no verificaban propiedad antes de `updateDoc`/`deleteDoc` | Verificación defensiva centralizada en `src/app/core/firestore/propiedad.ts` |
| Asignación de cama con residente de otra residencia | ✅ Prueba de servicio | `aislamiento.spec.ts` → `asignarResidente` | Se validaba la cama, pero no el residente destino | Se validan residente destino y ocupante anterior antes del `writeBatch` |
| Cargos y pagos | ✅ Reglas + prueba de servicio | `cargosYPagos` en `firestore.rules`, `aislamiento.spec.ts`, `movimiento.model.spec.ts` | Se podían editar monto/estado/concepto y vincular pagos a cargos ajenos | Pagos exigen cargo pendiente de la misma residencia; updates restringidos a `estado`, `updatedBy`, `updatedAt` |
| Indicaciones y administración de medicamentos | ✅ Reglas + 4 pruebas de modelo | `firestore.rules`, `medicamento.model.spec.ts`, `reglas.spec.ts` | La indicación clínica podía reescribirse; se podía forjar administrador/confirmante | Indicación inmutable salvo baja lógica; administración exige `confirmado`, `confirmadoPor`, `administradoPorUid` e indicación activa de la residencia |
| Registros de cuidados | ✅ Reglas + 6 pruebas de modelo | `registrosCuidados` en `firestore.rules`, `cuidado.model.spec.ts` | El autor podía ser suplantado | `autorUid == request.auth.uid`; sin edición ni borrado |
| Archivos (Storage) | ✅ Revisión + prueba estática | `storage.rules`, `reglas.spec.ts` | Cualquier miembro podía borrar archivos | La ruta exige la residencia del claim; borrado solo para `Administrador` |
| Reportes y exportación CSV | ✅ 2 pruebas | `src/app/features/informes/informe.model.spec.ts` | — | Escape de comillas, BOM UTF-8 y separador `;`; los listados se generan con datos filtrados por residencia en Firestore |
| Cloud Functions de usuarios | ✅ Revisión de código | `functions/src/index.ts` | Aceptaba permisos arbitrarios y permitía al administrador quitarse su propio rol | `permisosValidos()` valida el catálogo y se bloquea la propia desactivación/democión |
| Configuración institucional | ✅ Revisión de código | `core/services/configuracion.service.ts` | El documento no guardaba `residenciaId`, por lo que las reglas reforzadas lo rechazarían | Se escribe y valida `residenciaId` en alta/edición |
| Compilación de reglas en emulador | ⚠️ Pendiente | Sin proyecto Firebase de desarrollo ni emulador instalado | No se puede comprobar el despliegue real | Ejecutar en PROMPT 5 con `firebase-tools`; no se desplegó nada |
| Separación real Residencia A vs B en runtime | ⚠️ Pendiente | Requiere dos usuarios ficticios con claims distintos | Sin configuración Firebase válida (`REEMPLAZAR_*`) | Procedimiento en la sección “Pendientes” |
| Auditoría y backups | ⚠️ Pendiente | `auditoria` existe y solo la lee Admin; los eventos los escriben Cloud Functions solo para usuarios | No hay política de retención, backup probado ni restauración verificada | Definir en PROMPT 5 antes de cualquier publicación |
| Build de producción | ✅ | `npm run build` | — | Compila sin errores ni advertencias de presupuesto |
| Pruebas automatizadas | ✅ 62/62 | `npm test -- --watch=false` (16 archivos) | — | Incluye validaciones, sesión, aislamiento, invariantes de reglas y configuración de publicación |
| Dependencias | ✅ | `npm audit --audit-level=high` → 0 vulnerabilidades | — | Override `@grpc/grpc-js` ya aplicado |

## Datos médicos y exposición

- No se almacenan datos clínicos reales; los textos son de prueba en el código/models.
- Indicaciones, cuidados y administraciones son inmutables desde el cliente; solo se permiten altas y baja lógica de indicaciones.
- Las consultas de esas colecciones filtran por `residenciaId` en Firestore; los filtros de texto son solo en memoria.
- Los informes CSV respetan los permisos del rol y solo exportan datos de la residencia de la sesión.
- Riesgo pendiente: no existe aún una política formal de retención/anonimización de datos de salud ni una revisión legal local.

## Pendientes explícitos

1. **Configuración Firebase de desarrollo:** reemplazar `REEMPLAZAR_*` en `src/environments/environment.ts` con un proyecto separado de producción.
2. **Prueba runtime de dos residencias ficticias:** crear `residencia-a` y `residencia-b`, usuarios con claims `residenciaId` distintos, verificar que A no pueda leer/escribir/borrar/descargar de B y repetir para cada rol. Las pruebas actuales cubren la lógica y las reglas de forma estática, pero **no sustituyen al emulador**.
3. **Validar reglas con emulador:** instalar/ejecutar `firebase-tools` y comprobar `firestore.rules` y `storage.rules` antes de desplegar.
4. **Backups y recuperación:** no hay backup probado ni procedimiento de restauración ejecutado. No se ejecutaron operaciones destructivas.
5. **Auditoría completa:** actualmente solo se registran altas/ediciones de usuarios. Ampliar a operaciones sensibles (medicación, pagos, exportaciones) en la siguiente etapa.
6. **Rollback de Cloud Functions:** `crearUsuario` crea el usuario en Auth antes de escribir en Firestore; si falla la escritura posterior podría quedar un user sin perfil. No se aplicó borrado automático para evitar operaciones destructivas no autorizadas.
7. **GitHub remoto privado y nombre de residencia piloto:** aún no definidos; no hay publicación.
8. **Índices compuestos:** no se crearon; las consultas actuales usan un solo `where` y ordenan en memoria. Revisar en PROMPT 5 si el volumen crece.


## PROMPT 12 � Cierre

Ver `docs/AUDITORIA_FINAL_PROMPT12.md` y `docs/MATRIZ_PRUEBAS_PROMPT12.md`. `npm test` 108/108; `npm run build`; `npm --prefix functions run build`; `npm audit` 0. **No producci�n; no backup probado; no full Functions E2E; no accesibilidad f�sica; no CSP; no `compras/stock`.** Correcci�n cr�tica `permisos:[]`.
