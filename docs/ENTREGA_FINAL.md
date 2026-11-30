# Entrega final — SistGest Demo Geriátrico

**Fecha:** 30/11/2026
**Alcance:** publicación de la app Angular + Firebase en **plan Spark** (sin Blaze, sin facturación, sin servicios pagos).

---

## 1. Estado final

| Ítem | Estado |
|---|---|
| App publicada | ✅ **https://geriatrico-sistgest.web.app** (Firebase Hosting) |
| Proyecto Firebase | ✅ `geriatrico-sistgest` (Display: SistGest Demo Geriatrica, App Web: SistGest Demo Geriatrica) |
| Plan | ✅ **Spark** (Cloud Billing sin facturación vinculada) |
| Firestore | ✅ Base `default` creada en `southamerica-east1` |
| Autenticación | ✅ Email/Password (implementado); admin con claims pendiente de crear (Functions no disponibles en Spark) |
| Build producción | ✅ OK — 912,64 kB; 61 archivos en `dist/gestion-geriatrica/browser` |
| Tests | ✅ 127 OK / 28 archivos |
| Auditoría de dependencias | ✅ 0 vulnerabilidades (`npm audit --audit-level=high`) |
| Deploy Hosting | ✅ `Deploy complete!` |
| Verificación pública | ✅ Carga HTTPS OK, sin errores de consola/red, SPA + guards OK |

---

## 2. Módulos y funcionalidades implementadas

- Panel/dashboard, residentes, habitaciones y camas, personal, cuidados, medicamentos,
  administración/finanzas, informes (PDF/CSV/Excel), novedades, incidentes, agenda,
  documental, planes de atención, usuarios y permisos, control interno, portal de
  familiares, auditoría, ayuda y configuración/branding.

Detalle amplio: `docs/DOCUMENTACION_TECNICA.md`, `docs/MANUAL_USUARIO.md`.

---

## 3. Configuración (sin secretos)

- Angular: `src/environments/environment*.ts` (plantillas con `REEMPLAZAR_*`; el valor real
  lo escribe `tools/deploy-spark.js` contra la Management API de Firebase).
- Firebase CLI: `.firebaserc` local (`geriatrico-sistgest`, ignorado por git).
- Deploy Spark: `npm run deploy:spark` (`tools/deploy-spark.js`) — desplega solo
  `firestore:rules,firestore:indexes,hosting`.

---

## 4. Firestore

- Colecciones operativas: `residencias`, `usuarios`, `residentes`, `contactos`, `habitaciones`,
  `camas`, `personal`, `personal/{personalId}/turnos`, `personal/{personalId}/licencias`,
  `registrosCuidados`, `indicacionesMedicacion`, `administracionesMedicacion`, `cargosYPagos`,
  `novedades`, `entregasTurno`, `actividadesAgenda`, `documentosLegajo`, `auditoria`.
- Reglas: `firestore.rules` (aislamiento por `residenciaId`, inmutabilidad, licencias, IT).
- Índices: `firestore.indexes.json`.
- Storage: **no disponible en Spark** → adjuntos y logo manejados (logo por URL pública).

---

## 5. Errores conocidos y limitaciones del plan Spark

1. Cloud Functions no disponibles (requieren Blaze) → login/auditoría/usuarios degradados con mensajes claros.
2. Cloud Storage no disponible → logo por URL pública; adjuntos con error claro.
3. Backups administrados requieren Blaze → alternativa: export JSON/Admin SDK.
4. Deploy de reglas Firestore en proyecto nuevo: requirió habilitar API y tuvo error transitorio
   de API (HTTP 403 billing) → pendiente reintento; reglas ya en código y tests en verde.

---

## 6. Respaldos y restauración

Procedimiento completo: `docs/RESPALDOS_Y_RESTAURACION.md`. En Spark no hay backups administrados:
- Firestore: export vía Admin SDK / gcloud a bucket GCS.
- Auth: `firebase auth:export`.
- Verificar restauración en proyecto de prueba antes de restaurar producción.

---

## 7. Verificación final (PROMPT 12)

- URL pública: carga OK, sin errores consola/red, SPA + guards OK, recarga OK, deep links OK.

---

## 8. Estado del repositorio

- Último commit publicado: `40e2990` (`feat(config): logo por URL externa para Spark y respaldo de PROMPT 4`).
- Cambios sin publicar al corte de este documento: normalizadores de errores Firestore y scripts de
  Firebase CLI en `tools/` (este documento).
