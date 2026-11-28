# Despliegue real en Firebase

Script: `tools/deploy-real.js`.

No siembra ni sobrescribe datos de Firestore: solo configura el environment, compila, despliega reglas/Functions/Hosting y crea usuarios demo si faltan.

## Uso

1. Descargar el service account:
   Firebase Console → ⚙️ Project settings → **Service accounts** → **Generate new private key**.

2. Ejecutar:

```bash
node tools/deploy-real.js "C:\ruta\service-account.json"
```

Opcional:

```bash
$env:WEB_CONFIG = '{"apiKey":"...","authDomain":"...","projectId":"...","storageBucket":"...","messagingSenderId":"...","appId":"..."}'
$env:FIREBASE_PROJECT_ID = 'mi-proyecto'
node tools/deploy-real.js "C:\ruta\service-account.json"
```

## Qué hace

- Lee el `project_id` del service account.
- Obtiene la configuración web de Firebase Management API (o usa `WEB_CONFIG`).
- Escribe `src/environments/environment.production.ts`.
- Ejecuta `npm run build`.
- Despliega `firestore:rules`, `storage`, `functions` y `hosting`.
- Crea/actualiza usuarios demo:

| Usuario | Contraseña | Permisos |
|---|---|---|
| `demo@geriatrico.test` | `Demo1234!` | Administrador cliente |
| `it@geriatrico.test` | `Demo1234!` | `itSolutions` |
| `desarrollador@geriatrico.test` | `DemoDev2026!` | `itSolutions` + `desarrollador` |

- Credencial de activación final sugerida: `cliente-demo` / `DemoFinal2026!`.

## Requisitos

- Proyecto en plan **Blaze**.
- Servicios activos: Authentication (Email/Password), Firestore, Storage.
- Service account con permisos de Firebase Admin y Firebase Management.

## Después del deploy

URL: `https://<project-id>.web.app`

Para subir el environment generado:

```bash
git add src/environments/environment.production.ts
git commit -m "config: proyecto Firebase real"
git push
```
