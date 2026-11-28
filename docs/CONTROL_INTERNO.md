# Módulo Control interno – Registro de horas de desarrollo

Documento de traspaso técnico y funcional para continuar el desarrollo e incorporar el módulo a otro sistema.

- Versión del sistema: 1.11.0
- Fecha: 28/11/2026
- Proyecto de referencia: `demo-geriatrico` (emuladores locales)
- Uso: exclusivamente interno de IT Solutions. No genera ventas, facturas, deudas, presupuestos, ingresos ni movimientos de caja.

---

## 1. Objetivo y alcance

Llevar un control interno del tiempo invertido en crear, modificar, personalizar, actualizar, corregir, mantener y planificar los sistemas desarrollados por IT Solutions.

Incluye:

- Carga manual de horas.
- Cronómetro con pausa, reanudación y finalización.
- Historial con filtros.
- Resúmenes por proyecto, módulo, actividad, mes y año.
- Valor económico estimativo informativo.
- Informes PDF.
- Activación de versión final mediante credencial de usuario y contraseña.

No incluye: facturación, cobros, caja, ventas ni integración con el módulo económico de la residencia.

## 2. Ubicación dentro del sistema

Ruta funcional: **Configuración → Control interno → Registro de horas de desarrollo**.

Ruta directa: `/configuracion?seccion=control-interno`.

El módulo no agrega una ruta propia: es una tercera pestaña dentro de `Configuracion`, con un subenlace en el sidebar y un acceso privado en Ayuda.

Pestañas de Configuración:

1. Datos de la residencia.
2. Usuarios y permisos (según permiso `usuarios.ver`).
3. Control interno (según claim `itSolutions`).

Dentro de Control interno:

- Licencia de uso (demo/final y credenciales).
- Acceso IT propio (alta de usuarios IT).
- Registro de horas de desarrollo (solo claim `desarrollador`).

## 3. Acceso y seguridad

### 3.1 Claims

| Claim | Uso |
|---|---|
| `residenciaId` | Aislamiento multi-residencia, obligatorio. |
| `rol` | `Administrador`, `Profesional`, `Cuidador`, `Administrativo`. |
| `activo` | Sesión habilitada. |
| `permisos` | Catálogo existente; si falta se infiere del rol. Para IT con lista vacía se infiere del rol. |
| `itSolutions` | Habilita Control interno, licencias y credenciales. |
| `desarrollador` | Habilita exclusivamente el módulo de horas y su acceso en Ayuda. |

La autoridad es siempre el token de Firebase. Nunca se usa `localStorage` como fuente de permisos.

### 3.2 Usuario desarrollador de referencia

- Usuario: `mi-usuario-it@demo.test`
- Contraseña: `MiClaveIT2026!`
- Claims: `itSolutions: true`, `desarrollador: true`, `rol: Administrador`, `residenciaId: residencia-demo`.

El alta de IT propios se hace en *Control interno → Acceso IT propio* mediante la Cloud Function `crearUsuarioIT`, que solo ejecuta un usuario con `itSolutions: true`. La designación de desarrollador se hace con `marcarDesarrollador`, que solo ejecuta el desarrollador actual.

### 3.3 Reglas de Firestore

Se agregaron reglas específicas; no se modificaron las de las colecciones existentes salvo para incluir la verificación de licencia en `escrituraPropia()` y `borradoPropio()`.

```js
function esPersonalITs() {
  return activo() && request.auth.token.itSolutions == true;
}

function licenciaPermiteEscritura() {
  let lic = get(/databases/$(database)/documents/licencias/$(residenciaDelUsuario()));
  return !lic.exists
         || lic.data.modalidad == 'final'
         || lic.data.demoHasta == null
         || request.time < lic.data.demoHasta;
}

match /horasDesarrollo/{id} {
  allow read: if esPersonalITs();
  allow create: if esPersonalITs()
                && request.resource.data.residenciaId == residenciaDelUsuario()
                && request.resource.data.autorUid == request.auth.uid;
  allow update: if esPersonalITs()
                && resource.data.residenciaId == residenciaDelUsuario()
                && request.resource.data.residenciaId == residenciaDelUsuario();
  allow delete: if esPersonalITs() && resource.data.residenciaId == residenciaDelUsuario();
}

match /configuracionDesarrollo/{id} {
  allow read, write: if esPersonalITs();
}

match /licencias/{id} {
  allow read: if activo() && id == residenciaDelUsuario();
  allow create, update: if esPersonalITs();
  allow delete: if false;
}

match /credencialesLicencia/{usuario} {
  allow read, write: if esPersonalITs();
}
```

La licencia vencida bloquea escrituras del cliente, pero no bloquea lecturas ni las colecciones internas de IT.

## 4. Estructura de archivos

### Nuevos

- `src/app/features/control-interno/hora-desarrollo.model.ts`
- `src/app/features/control-interno/hora-desarrollo.model.spec.ts`
- `src/app/features/control-interno/horas-desarrollo.service.ts`
- `src/app/features/control-interno/horas-desarrollo.ts`
- `src/app/features/control-interno/horas-desarrollo.html`
- `src/app/features/control-interno/horas-desarrollo.css`
- `src/app/features/control-interno/horas-desarrollo.pdf.ts`
- `src/app/core/licencia/licencia.model.ts`
- `src/app/core/licencia/licencia.model.spec.ts`
- `src/app/core/licencia/licencia.service.ts`
- `src/app/core/auth/acceso-it.service.ts`

### Modificados principales

- `src/app/features/configuracion/configuracion.ts` / `.html` / `.css`
- `src/app/features/ayuda/ayuda.ts` / `.html` / `.css` / `ayuda.model.ts`
- `src/app/layout/layout.ts` / `.html` / `.css`
- `src/app/core/auth/auth.service.ts`
- `src/app/core/auth/validar-claims.ts` y su spec
- `src/app/core/models/usuario.model.ts`
- `src/app/core/seguridad/reglas.spec.ts`
- `src/app/app.routes.ts`
- `firestore.rules`, `storage.rules`
- `functions/src/index.ts`
- `docs/MANUAL_USUARIO.md`, `docs/DOCUMENTACION_TECNICA.md`
- `package.json`, `package-lock.json`, `angular.json` (dependencia `jspdf`).

## 5. Modelo de datos

`RegistroHoraDesarrollo`:

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | string | ID del documento. |
| `residenciaId` | string | Del claim, nunca del formulario. |
| `proyecto` | string | Proyecto o sistema. |
| `fecha` | string | `yyyy-mm-dd`. |
| `horaInicio` / `horaFin` | string | `HH:mm`; `horaFin` puede estar vacía. |
| `modulo` | string | Módulo trabajado. |
| `actividad` | ActividadDesarrollo | Una de las siete opciones. |
| `descripcion` | string | Trabajo realizado. |
| `horas` / `minutos` | number | Duración corregible manualmente. |
| `observaciones` | string | Notas libres. |
| `estado` | `En curso` \| `Finalizado` | Estado del registro. |
| `cargaHistorica` | boolean | Marca el antecedente inicial. |
| `autorUid` / `autorNombre` | string | Auditoría. |
| `createdAt` / `updatedAt` | string | ISO. |
| `cronometroInicioMs`, `cronometroAcumuladoMs`, `cronometroPausado` | number/boolean | Estado persistente del cronómetro. |

Actividades permitidas: Desarrollo, Personalización, Modificación, Corrección de errores, Mantenimiento, Actualización, Investigación y planificación.

Cálculos puros en `hora-desarrollo.model.ts`:

- `duracionEntreHoras(inicio, fin)`: rechaza rangos inválidos.
- `minutosRegistro`: solo suma registros finalizados.
- `formatearDuracion`, `formatearCronometro`.
- `valorEstimado(totalMinutos, valorHora)`.
- `filtrarRegistros`, `totalizarPor`, `totalMinutos`.
- `validarHoraDesarrollo`, `esDuplicado`, `esFechaValida`.

## 6. Flujos funcionales

### 6.1 Carga manual

El formulario permite cargar proyecto, fecha, horarios, módulo, actividad, descripción, horas, minutos y observaciones. El botón **Calcular desde horarios** sugiere horas y minutos, que se pueden corregir antes de guardar.

Validaciones: campos obligatorios, fecha real, actividad del catálogo, rango horario válido, minutos entre 0 y 59 y detección de duplicados.

### 6.2 Cronómetro

Acciones: **Iniciar tarea**, **Pausar**, **Reanudar**, **Finalizar**.

El estado se guarda en el propio registro (`cronometroInicioMs`, `cronometroAcumuladoMs`, `cronometroPausado`) y en un centinela `configuracionDesarrollo/cronometro`. Las cuatro operaciones usan `runTransaction` para trabajar con snapshots frescos y evitar:

- dos tareas activas,
- doble conteo por doble clic,
- escrituras sobre registros ya finalizados.

Al finalizar se guarda el tiempo acumulado y se abre el registro para revisión/corrección manual.

Accesos rápidos:

- **Iniciar pruebas generales**: precarga módulo *Pruebas generales del sistema* y actividad *Mantenimiento*.
- **Iniciar actualizaciones/reportes**: precarga módulo *Actualizaciones y reportes* y actividad *Actualización*.

### 6.3 Historial y filtros

Tabla con fecha, proyecto, módulo, actividad, descripción, tiempo y acciones *Editar* / *Eliminar*. Los registros en curso muestran *Pendiente* y no se editan desde la tabla.

Filtros: proyecto, desde, hasta, módulo y actividad. *Limpiar* restablece los filtros.

### 6.4 Resúmenes

- Total general.
- Por proyecto, por módulo y por actividad.
- Resumen mensual y anual.
- Valor estimativo: `Math.round((totalMinutos / 60) * valorHora)`.

Aclaración visible obligatoria:

> Valor estimativo del tiempo de desarrollo. Importe informativo interno, no constituye una operación comercial.

### 6.5 Informe PDF

`horas-desarrollo.pdf.ts` usa `jspdf` y se carga de forma diferida. Incluye:

- proyecto o "Todos los proyectos",
- período,
- fecha de generación,
- detalle de actividades,
- horas registradas,
- totales acumulados,
- valor estimativo,
- aclaración informativa.

### 6.6 Activación final

La credencial de activación es usuario + contraseña:

- IT crea la credencial en *Control interno → Licencia de uso*.
- La contraseña se guarda hasheada con `scrypt` y sal aleatoria.
- El administrador del cliente la ingresa en *Datos de la residencia* o en el panel *Activación final del producto* dentro de horas.
- `activarLicencia` valida con `timingSafeEqual`, marca la credencial como usada y cambia `licencias/{residenciaId}` a `final` en una transacción.

Demo de referencia: `cliente-demo` / `DemoFinal2026!`, vigente hasta 28/12/2026.

## 7. Cloud Functions

| Función | Acceso | Función |
|---|---|---|
| `crearUsuarioIT` | `itSolutions` | Alta de usuario IT propio con claim `itSolutions`. |
| `marcarDesarrollador` | `desarrollador` | Designa desarrollador a otro usuario. |
| `crearCredencialLicencia` | `itSolutions` | Guarda usuario, sal y hash de la credencial. |
| `activarLicencia` | Administrador de la residencia | Valida credencial y activa versión final. |
| `crearUsuario` / `actualizarUsuario` | Administrador | Altas y cambios; conservan claims internos y revocan tokens. |

Nota: se usa `FieldValue.serverTimestamp()` importado desde `firebase-admin/firestore`, no `admin.firestore.FieldValue`.

## 8. Colecciones Firestore

| Colección | Contenido |
|---|---|
| `horasDesarrollo/{id}` | Registros de horas. |
| `configuracionDesarrollo/referencia` | Valor de referencia por hora, moneda. |
| `configuracionDesarrollo/cronometro` | Centinela de tarea activa. |
| `licencias/{residenciaId}` | Modalidad demo/final y fechas. |
| `credencialesLicencia/{usuario}` | Usuario, salt, hash y estado de la credencial. |

No se escriben colecciones de administración, ventas ni caja.

## 9. Registro histórico inicial

Documento: `horasDesarrollo/historico-2026-11-28`.

- Fecha: 28/11/2026.
- Hora de inicio: 09:30.
- Hora de finalización: pendiente.
- Proyecto: Sistema de gestión y administración para residencias geriátricas (IT Solutions).
- Actividad: Personalización.
- Módulo: Modificación y personalización del sistema.
- Descripción: personalización del sistema actual, incluyendo modificaciones, configuraciones, mejoras e incorporaciones de la jornada.
- Estado: En curso.
- Horas y minutos: 0 / 0.
- `cargaHistorica: true`.

No es una tarea iniciada automáticamente por el cronómetro. Se puede editar para completar la finalización y calcular la duración.

## 10. Pruebas realizadas

- Build de Angular ✅ y 88/88 pruebas ✅.
- Persistencia tras cerrar sesión y volver a ingresar ✅.
- Cronómetro: iniciar, pausar, reanudar, finalizar y persistencia tras recarga ✅.
- Duplicados rechazados con mensaje ✅.
- Cálculo `09:00–11:00 = 2 h 00 min` ✅.
- Estimativo `2 h × $40.000 = $80.000` ✅.
- PDF generado con encabezado `%PDF-1.3` ✅.
- Acceso: desarrollador ve el módulo; administrador cliente no ✅.
- Demo vencida: escritura rechazada con 403 ✅.
- Activación final: credencial válida cambia la licencia y deja la credencial usada ✅.
- Conteo de datos antes/después de activar sin cambios ✅.
- Ayuda con sección nueva y advertencia ✅.

## 11. Guía para incorporarlo a otro sistema

1. Copiar la carpeta `src/app/features/control-interno/` y `src/app/core/licencia/`.
2. Copiar `src/app/core/auth/acceso-it.service.ts`.
3. Agregar a `UsuarioSesion` los campos `itSolutions` y `desarrollador`, y leerlos en `sesionDesdeClaims()` desde los claims del token.
4. Exponer `esPersonalITs` y `esDesarrollador` como `computed` en `AuthService`.
5. Agregar la pestaña *Control interno* en Configuración y el componente `<app-horas-desarrollo>` detrás de `esDesarrollador`.
6. Agregar el subenlace del sidebar y el bloque privado de Ayuda.
7. Cargar la licencia en `Layout.ngOnInit()` mediante `LicenciaService.cargar()`.
8. Agregar las reglas de `horasDesarrollo`, `configuracionDesarrollo`, `licencias` y `credencialesLicencia` al `firestore.rules` destino, y el helper `licenciaPermiteEscritura()` antes de `escrituraPropia()`.
9. Publicar las Cloud Functions listadas y comprobar que usan `FieldValue` importado.
10. Instalar `jspdf` y mantener `allowedCommonJsDependencies` en `angular.json`.
11. Sembrar la licencia demo y, si se requiere, el registro histórico con Admin SDK.
12. Verificar que el proyecto destino use el mismo esquema de claims `residenciaId`/`rol`/`activo`.

## 12. Consideraciones

- El trabajo realizado fuera del sistema (por ejemplo desde OpenCode) no se detecta automáticamente: se registra con los accesos rápidos al cronómetro o editando el registro.
- El valor económico es solo informativo; está prohibido usarlo para facturación o caja.
- El cronómetro depende de que el reloj del cliente sea razonable; se aplica `Math.max(0, ...)` para evitar negativos.
- Para Multi-residencia real, el desarrollador debe tener un `residenciaId` válido o adaptar las reglas a un ámbito puramenteglobal de IT.
- La versión final no caduca; la demo sí.

---

Generado desde `docs/CONTROL_INTERNO.md` con el script `tools/generar-pdf-control-interno.js`.
