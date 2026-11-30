# Checklist de publicación controlada — PROMPT 5

**Estado: NO PUBLICADO.** No se cambió el proyecto Firebase de producción, no se desplegaron reglas/functions/hosting y no se ejecutaron operaciones destructivas. Este documento es un procedimiento preparado, no una ejecución.

## Reglas de oro

1. Desarrollo, pruebas y producción son **proyectos Firebase distintos**.
2. Ningún dato personal o clínico real se carga en desarrollo/pruebas.
3. Nadie despliega sin autorización explícita del responsable.
4. Todo cambio sensible va precedido de commit local y backup.
5. El `residenciaId` nunca se toma de un formulario ni del `localStorage`: sale del custom claim del token.

## Checklist previo

### Código y calidad

- [x] `npm install` con `package-lock.json` versionado
- [x] `npm run build` sin errores ni advertencias de presupuesto
- [x] `npm test -- --watch=false` en verde
- [x] `npm audit --audit-level=high` → 0 vulnerabilidades
- [x] `cd functions && npm run build` sin errores
- [x] `git status` limpio antes de cada entrega
- [x] Sin remoto GitHub configurado todavía (crear privado antes de compartir)
- [ ] Ejecutar `npm run check:release` de nuevo inmediatamente antes de cualquier despliegue

### Configuración y secretos

- [x] `environment.ts`, `development`, `test`, `production` y `local.example` solo contienen `REEMPLAZAR_*`
- [x] `environment.local.ts` y `.firebaserc` están ignorados por git
- [x] `serviceAccount*.json` está ignorado por git
- [x] `angular.json` usa file replacements por configuración
- [x] `firebase.json` referencia reglas, índices, functions, hosting y emuladores
- [ ] Copiar `.firebaserc.example` a `.firebaserc` **solo en local** y completar con proyecto de desarrollo/pruebas
- [ ] Verificar que el pipeline de CI use secretos, nunca archivos versionados
- [ ] Confirmar que `npm run build:prod` apunta al proyecto de producción autorizado antes de desplegar

### Firebase y seguridad

- [x] Reglas de Firestore exigen `residenciaId` anterior y nuevo en cada actualización
- [x] Lectura de `usuarios/{uid}` restringida a la residencia del claim
- [x] Indicaciones clínicas inmutables salvo baja lógica
- [x] Administraciones exigen confirmación explícita y responsables reales
- [x] Cargos/pagos restringidos y vinculados a la misma residencia
- [x] Storage exige ruta `residencias/{residenciaId}` del claim y borrado solo de administrador
- [x] Cloud Functions validan catálogo de permisos y bloquean auto-desactivación/democión
- [x] Headers de hosting: `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` y `COOP`
- [ ] Definir y probar un `Content-Security-Policy` definitivo en staging (no se aplicó uno restrictivo sin prueba real contra Firebase/Google Fonts)
- [ ] Validar reglas compilando en emulador con `firebase-tools`
- [ ] Repetir prueba A vs B (dos residencias ficticias) para cada rol

### Datos, logs y operación

- [x] No se usaron datos reales ni clínicos
- [x] Procedimiento de backup documentado en `docs/RESPALDOS_Y_RESTAURACION.md`
- [x] Procedimiento de alta de residencia documentado en `docs/ALTA_NUEVA_RESIDENCIA.md`
- [ ] Ejecutar backup real antes del primer despliegue
- [ ] Definir retención/anonimización de datos de salud con el área legal
- [ ] Ampliar auditoría a medicación, pagos y exportaciones
- [ ] Revisar logs de Functions/Auth/Firestore después de la prueba piloto
- [ ] Verificar accesibilidad con lector de pantalla y navegación por teclado en la piloto
- [ ] Validar diseño responsive en móvil/tablet reales

## Instrucciones paso a paso (solo con autorización)

1. **Verificación local**

   ```bash
   npm run check:release
   cd functions && npm run build && cd ..
   git status
   ```

2. **Preparar proyecto de pruebas**

   ```bash
   cp .firebaserc.example .firebaserc   # completar solo con proyectos de desarrollo/pruebas
   npx firebase-tools emulators:start --project demo-geriatrico
   # Auth 9099, Functions 5001, Firestore 8080, Hosting 5000, Storage 9199
   npm run serve:test                   # otra terminal; usa environment.emuladores.ts
   ```

3. **Probar en emulador**

   - Crear dos residencias ficticias y un usuario por rol en cada una.
   - Confirmar que A no puede leer, editar, borrar ni descargar datos de B.
   - Repetir flujo crítico: alta de residente → asignación de cama → cuidado → indicación → administración confirmada → cargo → pago → informe CSV.

4. **Desplegar primero en desarrollo/pruebas**

   ```bash
   npx firebase-tools use desarrollo
   npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage,functions --project desarrollo
   npm run build:prod   # solo si la configuración de producción fue autorizada
   npx firebase-tools hosting:channel:deploy v1 --project desarrollo
   ```

   El canal de preview es una URL temporal: **no es producción**.

5. **Smoke test del canal**

   - Login, logout y recuperación.
   - Dashboard con permisos correctos por rol.
   - Una operación por módulo con datos ficticios.
   - Intento deliberado de acceso cruzado entre A y B (debe fallar).

6. **Backup y autorización**

   - Ejecutar el procedimiento de `docs/RESPALDOS_Y_RESTAURACION.md`.
   - Obtener autorización explícita por escrito para tocar producción.

7. **Solo entonces publicar**

   ```bash
   npx firebase-tools use produccion
   npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage,functions --project produccion
   npm run build:prod
   npx firebase-tools deploy --only hosting --project produccion
   ```

8. **Post-despliegue**

   - Repetir smoke test en producción con la residencia piloto autorizada.
   - Revisar logs de Functions y tasas de error.
   - Confirmar que no aparecen datos de otra residencia en los listados.
   - Registrar versión desplegada y commit exacto.

## Rollback

- Hosting: volver a la versión anterior desde Firebase Hosting o desplegar el commit anterior.
- Reglas/functions: volver al commit anterior y redesplegar **solo con autorización**.
- Datos: restaurar únicamente en un proyecto de prueba desechable primero; cualquier restauración en producción requiere autorización explícita.
- No se ejecutó ninguno de estos pasos en esta entrega.

## Pendientes conocidos

- Sin proyecto Firebase real de desarrollo ni credenciales válidas (`REEMPLAZAR_*`).
- Sin validación runtime de reglas en emulador ni prueba A vs B ejecutada.
- Sin backup ejecutado ni política de retención definida.
- Sin repositorio GitHub remoto; sin nombre de residencia piloto confirmado.
- Auditoría parcial (solo usuarios); índices compuestos vacíos porque las consultas actuales usan un solo `where` y ordenan en memoria.
- CSP restrictivo y prueba de accesibilidad/responsive aún pendientes.

## Recomendaciones para la siguiente versión

1. Completar el piloto con una sola residencia y después ampliar módulos: historia clínica, visitas, nutrición, actividades, inventario y portal de familiares.
2. Añadir paginación/consultas indexadas antes de cargar volúmenes reales.
3. Ampliar auditoría y alertas a medicación, pagos, exportaciones y cambios de roles.
4. Definir política de retención/anonimización y backup automático con prueba de restauración periódica.
5. Revisar CSP, accesibilidad y rendimiento con datos reales autorizados.


## PROMPT 12 � Auditor�a final (no publicaci�n)

- [ ] `npm test -- --watch=false` **108/108**; `npm run build`; `npm --prefix functions run build`; `npm audit --audit-level=high`.
- [ ] `npm run check:release` ejecutado en entorno autorizado antes de publicar (en PROMPT 12 no se ejecuta completo; no se publica).
- [ ] `docs/AUDITORIA_FINAL_PROMPT12.md`, `docs/MATRIZ_PRUEBAS_PROMPT12.md`, `docs/REGISTRO_VERSION_PROMPT12.md`, `CHANGELOG.md`.
- [ ] Versi�n **1.12.0** `src/app/core/version.ts`.
- [ ] `permisos:[]` no revoca todo; `PERMISOS_POR_ROL`; `PERMISOS_VALIDOS`; `Familiar` no panel.
- [ ] `auditoria` `write:false`; `/auditoria`; `registrarAuditoria`; `registrarAccesoDocumento`; `auditar*`.
- [ ] `firestore.rules` `storage.rules` `firestore.indexes.json` `functions` aplicados SOLO con autorizaci�n en proyecto de prueba/producci�n.
- [ ] Emulador independiente `demo-geriatrico`, **datos ficticios, no cl�nicos reales**.
- [ ] `backup/restauraci�n` NO ejecutada; `RESPALDOS_Y_RESTAURACION`; **no producci�n**.
- [ ] `compras/stock` no implementado; `registrosCuidados` inmutable; no `Familiar` cl�nica; no firma digital certificada.
