# Registro de versión — PROMPT 12

## Versión actual

- **Sistema:** `VERSION_SISTEMA = 1.12.0` en `src/app/core/version.ts`
- **Fecha de registro:** `30/11/2026`
- **`package.json`/`package-lock`:** **1.12.0**; registro UI `core/version.ts`.
- **No publicado en producción.** No se modificaron datos reales. No se crearon backups reales.

## Cambios desde 1.11.0 (28/11/2026)

### PROMPT 02 — Libro de novedades y entrega de turnos
- `novedades`, `entregasTurno`, adjuntos, historial, responsables, estados, notificaciones.
### PROMPT 03 — Incidentes
- `incidentes`, clasificación, prioridad, medidas, derivación, seguimiento, correcciones, PDF, notificaciones.
### PROMPT 04 — Agenda y alertas
- `actividadesAgenda`, vistas, alertas, responsables, finalización, escalamiento, notificaciones.
### PROMPT 05 — Documentación
- `documentosLegajo`, adjuntos, acceso, vencimientos, aceptación, historial, nivel de acceso, documentos autorizados.
### PROMPT 06 — Portal familiar
- rol `Familiar`, módulo opcional, `autorizacionesFamiliares`, proyección segura, revocación, visitas, comunicaciones, notificaciones, trámites; **no firma digital certificada**; sin clínica/privado sin autorización.
### PROMPT 07 — Dashboard profesional
- indicadores, filtros, gráficos, rol, permisos, datos Firebase.
### PROMPT 08 — Auditoría avanzada
- `auditoria` server-side, `registrarAuditoria`, `registrarAccesoDocumento`, triggers, `/auditoria`.
### PROMPT 09 — Planes individuales de atención
- `planesAtencion`, objetivos, actividades, responsables, revisión, historial, validación profesional, agenda/cuidados, cumplimiento. **No diagnósticos/tratamientos automáticos.**
### PROMPT 11 — Informes avanzados
- `TipoInforme`, filtros, **CSV + Excel + PDF**, metadata/logo. **`compras-stock` sin módulo persistido.**
### PROMPT 12 — Auditoría final
- `validar-claims.ts`: `permisos: []` ya no revoca todo; `permisosPorRol` se infiere si no hay lista explícita no vacía. `Familiar` sin permisos inferidos.
- documentación actualizada; informe y matriz.

## No implementado / pendiente
- No `compras` ni `stock`.
- No firma digital certificada.
- No historia clínica completa; no diagnósticos automáticos.
- No backup/restauración probado; no retención legal.
- No push FCM; notificaciones Firestore.
- No CSP validado; no accesibilidad física/lector; no producción.
- `crearUsuario` no atómico; `registrosCuidados` inmutable; sin corrección UI nativa (solo nuevo aclaratorio); `permisos` explícito puede reducir acceso pero no inventar `rol`; `Familiar` no acceso panel.
