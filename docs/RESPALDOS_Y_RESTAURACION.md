# Estrategia de backup y restauración

**Estado: documentada, NO ejecutada. PROMPT 12 no crea backups, no restaura, no modifica producción.** No se crearon backups, no se restauró nada y no se ejecutaron operaciones destructivas. Los comandos son un procedimiento propuesto para entornos autorizados.

## Principios

- Un backup es válido solo si se probó una restauración en un proyecto de prueba desechable.
- Nunca restaurar directamente en producción: primero en otro proyecto y con autorización explícita.
- Los exports de Auth pueden contener correos y claims: almacenarlos cifrados y con acceso restringido.
- Los entornos de prueba no deben contener datos reales; por eso tampoco sus backups.

## Antes de un cambio sensible

1. Commit local limpio (`git status`).
2. Export de Firestore.
3. Copia de Storage.
4. Export de usuarios de Auth (sin exponerlo en el repositorio).
5. Registrar fecha, proyecto, commit y responsable.

## Comandos propuestos (no ejecutados)

Reemplazar `<bucket-backups>`, `<proyecto>` y `<fecha>` por valores del entorno autorizado.

### Firestore

```bash
gcloud firestore export gs://<bucket-backups>/firestore/<fecha> --project=<proyecto>
```

Exporta todas las colecciones. No modifica los datos originales.

### Storage

```bash
gsutil -m cp -r gs://<bucket-storage> gs://<bucket-backups>/storage/<fecha>
```

### Authentication

```bash
npx firebase-tools auth:export usuarios-auth-<fecha>.json --format=JSON --project=<proyecto>
```

Guardar el archivo fuera del repositorio. `.gitignore` ya ignora `serviceAccount*.json`, pero no ignora exports genéricos: no crearlos dentro de la carpeta del proyecto.

### Reglas, índices y configuración

El código de reglas, índices, hosting y functions ya está versionado en git. No hace falta un backup separado; sí registrar el commit exacto desplegado.

## Restauración (solo en proyecto de prueba autorizado)

```bash
gcloud firestore import gs://<bucket-backups>/firestore/<fecha> --project=<proyecto-pruebas>
gsutil -m cp -r gs://<bucket-backups>/storage/<fecha> gs://<bucket-storage-pruebas>
```

Advertencia: `firestore import` sobrescribe el proyecto destino. Por eso **nunca** se ejecuta sobre producción sin autorización explícita y una verificación previa.

La restauración de Auth no se automatizó: depende del algoritmo de hash y de los claims. Debe hacerse con un script Admin SDK revisado, y después verificar que los claims `residenciaId`, `rol`, `activo` y `permisos` quedaron correctos.

## Verificación post-restauración

- [ ] Proyecto destino es claramente de prueba/desechable
- [ ] Colecciones con `residenciaId` íntegro
- [ ] Claims correctos y token refrescado en usuarios de prueba
- [ ] Archivos de Storage accesibles solo desde su residencia
- [ ] `npm run check:release` en verde sobre el código desplegado
- [ ] Prueba A vs B vuelve a fallar como corresponde
- [ ] Sin datos de producción mezclados con pruebas

## Frecuencia recomendada

| Momento | Acción |
|---|---|
| Antes de cada despliegue | Export completo + commit |
| Después de registrar una residencia | Export completo |
| Semanal en piloto | Export programado con retención definida |
| Mensual | Restauración de prueba en proyecto desechable |

La retención y la anonimización de datos de salud todavía no están definidas: requieren decisión legal/operativa antes de publicar. **No hay backup probado ni política.**
