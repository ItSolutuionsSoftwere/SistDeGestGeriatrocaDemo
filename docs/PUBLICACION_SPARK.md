# Publicación en plan Spark (sin Functions ni Storage)

**Alcance:** Hosting + Authentication + Cloud Firestore (reglas e índices).
**Fuera de Spark:** Cloud Functions y Cloud Storage (la tabla oficial de precios los marca como *Not applicable* en Spark, consultada el 30/11/2026).

## Qué funciona en Spark

- Login por email/contraseña y “Recordarme”.
- Sesión desde custom claims, guards y permisos.
- CRUD de residentes, habitaciones/camas, personal, cuidados, medicamentos, administración, informes, novedades, incidentes, agenda, documental y planes.
- Reglas de Firestore e índices.
- Exportaciones PDF/CSV/Excel en el cliente.

## Qué no funciona en Spark

| Función | Motivo | Comportamiento actual |
|---|---|---|
| Alta/edición/baja de usuarios | Cloud Functions | La UI muestra “función no disponible (requiere Cloud Functions, fuera del plan Spark)”. |
| Activación de licencia y credenciales | Cloud Functions | Aviso claro; la licencia se puede iniciar como demo desde IT (escritura directa permitida por reglas). |
| Auditoría de sesión y de accesos | Cloud Functions | Es *best-effort*: no bloquea login/logout ni la apertura de documentos. |
| Auditoría automática de escrituras | 10 triggers | No se registra; las escrituras del cliente siguen funcionando. |
| Logo | Cloud Storage | **Resuelto:** Configuración permite pegar una URL pública https del logo. |
| Adjuntos de novedades y documental | Cloud Storage | La subida falla con un mensaje claro; el resto del módulo sigue operativo. |

## Procedimiento

1. Crear un proyecto Firebase **Spark** y habilitar:
   - Authentication → Email/Password.
   - Cloud Firestore (modo producción).
2. Crear el administrador inicial con el Admin SDK (service account **fuera del repositorio**). Debe tener claims:
   - `residenciaId` (string no vacío)
   - `rol` (`Administrador`)
   - `activo: true`
   - `permisos: []` (se interpreta como todos los del rol)
   - `usuario` (alias, por ejemplo `Greriatrico.Admin.its`)
3. Crear el documento `usuarios/{uid}` con `residenciaId`, `nombre`, `email`, `rol`, `activo` y `permisos`.
4. Exportar respaldos:
   - Firestore (JSON con Admin SDK o export administrado si estuviera disponible).
   - Lista de usuarios de Authentication.
   - Verificar la restauración en un proyecto de prueba.
5. Publicar:

   ```powershell
   $env:CONFIRM_PRODUCTION = "<project-id>"
   $env:FIRESTORE_BACKUP   = "C:\backups\firestore"
   $env:AUTH_BACKUP        = "C:\backups\auth"
   $env:CONFIRM_BACKUP_VERIFIED = "1"
   npm run deploy:spark -- "C:\ruta\service-account.json"
   ```

   El script:
   - obtiene la configuración web del proyecto,
   - escribe `src/environments/environment.production.ts`,
   - crea `.firebaserc` local si falta (no versionado),
   - ejecuta tests, build de producción, auditoría de dependencias, build de Functions y `check:final`,
   - despliega **solo** `firestore:rules,firestore:indexes,hosting`.

6. Smoke test real:
   - login del administrador,
   - cambio de contraseña,
   - alta de residente, habitación y cama,
   - un registro de cuidado y un informe PDF,
   - cierre de sesión.

## Rollback

- Hosting: volver a la versión anterior desde Firebase Hosting o desplegar el commit previo.
- Reglas/índices: restaurar el commit anterior y redesplegar solo con autorización.
- Datos: restaurar primero en un proyecto de prueba desechable.

## Pendientes antes de publicar

- Crear el administrador real y rotar la contraseña inicial documentada.
- Configurar `environment.production.ts` y `.firebaserc` con el proyecto autorizado.
- Ejecutar y verificar el backup.
- Validar la CSP en staging real.
- Elegir una URL https del logo. **Implementado:** Configuración → Logo de la institución → “URL pública de la imagen”.
  - La imagen se ve en el sidebar, la ficha institucional y los informes.
  - Para que también se incruste en los PDF, el servidor de la imagen debe permitir CORS; si no, el PDF se genera sin logo (el resto funciona).
- Normalizar la codificación de los documentos heredados (`docs/CHECKLIST_PUBLICACION.md` y `README.md` tienen caracteres no UTF-8).
