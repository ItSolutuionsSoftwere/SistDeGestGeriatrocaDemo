# Manual breve de usuario

Versión 1.12.0 (30/11/2026). Los nombres de pantalla pueden variar levemente según los permisos del rol: si una opción no aparece en el menú, el perfil no tiene ese permiso.

## Acceso

> **ADMINISTRADOR INICIAL (entorno final/emulador, datos ficticios — DESTACADO):**
> - **USUARIO:** `Greriatrico.Admin.its`
> - **Contraseña:** `Geriatrico2026`
> - **Rol:** `Administrador`, `activo`, `residenciaId`, `permisos: []` → tratado como `TODOS`.
> - Internamente Firebase Auth usa email; el alias `Greriatrico.Admin.its` se resuelve a un email sintético `@geriatrico.test` (p. ej. `Greriatrico.Admin.its@geriatrico.test`). Podés ingresar **con o sin `@`**. El claim `usuario` guarda `usuarios.usuario = Greriatrico.Admin.its`.
> - **No hay usuarios `demo`.** No existe contraseña `Demo1234!`. La contraseña **no se guarda en Firestore** ni en auditoría; la gestiona Firebase Auth.
> - **Cambiala inmediatamente** y no compartas secretos. Esta credencial es inicial solo para emulador/pruebas; no uses datos reales ni clínicos.

1. Ingresá con **correo electrónico (o alias `usuario` sin @) y contraseña**.
2. *Recordar credenciales* mantiene la sesión en el navegador; si no lo marcás, la sesión termina al cerrar la pestaña.
3. *¿Olvidaste tu contraseña?* envía un correo de restablecimiento. Si el correo no está registrado, el mensaje es neutral por seguridad.
4. La pantalla de ingreso es genérica; el nombre y el logo de la residencia aparecen recién dentro del sistema y podés cambiarlos desde **Configuración**. En el sidebar el orden es: **Usuarios** (arriba), **Configuración**, **Ayuda** (abajo). **Usuarios** es una pantalla propia `/usuarios`; **no** está dentro de Configuración.
5. La opción **Ayuda**, al final del sidebar, abre el instructivo completo y el historial de nuevas actualizaciones.
6. *Cerrar sesión* está al pie del sidebar y también en el encabezado, a la derecha del contacto.
7. **Cuenta propia / propio administrador:** el **Administrador** puede cambiar su **propio `nombre`**, **`usuario`**, **`email`** y **`contraseña`**; **no** puede eliminarse a sí mismo ni degradarse/desactivarse. **Administrador** puede, además, **crear** usuarios, **editar** `nombre`/`usuario`/`email`/`contraseña`/`rol`/`permisos`/`activo` de otros y **eliminar otros usuarios**. Todo se valida **server-side**; la contraseña nunca se persiste en Firestore; se revocan tokens (`revokeRefreshTokens`); se registra **auditoría**.

El contacto de soporte **IT Solutions - Desarrollo de software**, **WhatsApp**, **logo**, **3517889788** aparece dentro de **Ayuda**; también se muestran datos de contacto de la residencia cargados en Configuración.

## Apariencia

El sistema usa un **único tema cálido** en todo el sistema. No hay selector de tema ni modo oscuro, y no se guarda ninguna preferencia visual en el navegador.

Si la cuenta está inactiva, no tiene residencia asignada o el rol no es válido, el sistema cierra la sesión y pide contactar al administrador.

## Roles y alcance

| Rol | Alcance principal |
|---|---|
| Administrador | Todo el sistema, usuarios, configuración y aprobaciones |
| Profesional | Residentes, cuidados, indicaciones, administración de medicamentos, informes |
| Cuidador | Residentes, cuidados y administración de medicamentos indicados |
| Administrativo | Residentes, habitaciones/camas, personal, cargos/pagos, configuración de solo lectura |
| Familiar | Portal independiente `/portal-familiares`, **opcional** y solo si la institución lo habilita; **no panel administrativo**, no información clínica ni privada sin autorización expresa + permiso específico. |

Los permisos reales vienen de los custom claims de Firebase. Un cambio de rol requiere que el usuario cierre e ingrese nuevamente (o recargue para refrescar token). `permisos` opcional: si falta **o es `[]`**, se infiere del `rol`; una lista explícita no vacía puede restringir, sin inventar permisos desconocidos. `Familiar` no infiere permisos del panel.

## Residentes y contactos

- **Residentes**: alta con datos mínimos, estado (activo/inactivo), ingreso/egreso, búsqueda y filtro por estado.
- **Ficha del residente**: datos generales y contactos responsables (alta, edición y borrado).
- No cargues datos clínicos innecesarios: este MVP no es una historia clínica completa.

## Habitaciones y camas

- Creá habitaciones con número, capacidad y estado.
- En el detalle podés agregar camas, cambiar su estado y asignar/liberar residentes.
- La asignación es atómica: si falla, no queda una cama ocupada sin residente o viceversa.

## Personal

- Alta de agentes con datos laborales, rol interno y estado.
- La ficha individual permite registrar turnos (fecha, tipo y horario) y licencias.
- Cualquier miembro activo puede solicitar una licencia; solo el Administrador la aprueba o rechaza.

## Cuidados

- Registrá por residente: tipo, turno, observaciones/evolución y fecha.
- El sistema guarda automáticamente quién registró el cuidado.
- Los registros no se editan ni se borran: son trazables. Para corregir, cargá un nuevo registro aclaratorio.

## Medicamentos

- **Indicación**: la firma un profesional con residente, fármaco, dosis, vía, horario y profesional indicador. El sistema **no calcula ni modifica** la indicación.
- **Administración**: se registra la dosis administrada, horario programado, observaciones y quién la administró/confirma. Requiere una **confirmación explícita**; no se marca como administrada automáticamente. **No hay campo `resultado`.**
- Una indicación puede darse de baja lógicamente; no se reescribe su contenido clínico.

## Administración económica

- Cargá un cargo por residente con concepto e importe. **Nota:** la documentación habla de vencimiento, pero el modelo actual no tiene `fechaVencimiento` en `cargosYPagos`.
- Registrá un pago vinculado a un cargo pendiente; el sistema actualiza el estado de forma atómica.
- Podés anular un cargo pendiente y emitir un recibo simple imprimible.
- Solo ves los cargos y pagos de tu residencia.

## Dashboard e informes

- El dashboard muestra la hora actual en tiempo real y un saludo con el nombre de la empresa y el nombre del sistema. El nombre del usuario aparece en la línea de detalle.
- Los datos de la institución contratante se consultan dentro de **Configuración → Datos de la residencia**.
- El nombre del sistema se cambia desde **Configuración → Nombre del sistema** y se refleja en el saludo sin recargar.
- Los textos *Buen día*, *Buenas tardes*, etc. se cargan en **Configuración → Saludos de la pantalla principal**. Cada franja (mañana, tarde y noche) se edita por separado; si se deja vacía se usa el texto por defecto.
- El nombre de la empresa del saludo es la **Razón social** si fue cargada; si no, se usa el **Nombre de la institución**.
- El dashboard muestra residentes activos, ocupación, saldo pendiente, cuidados e indicaciones según tus permisos.
- En Informes podés filtrar listados y exportar **CSV** (BOM UTF-8, separador `;`, anti CSV injection), **Excel** (`.xls` SpreadsheetML) y **PDF**, con nombre de residencia, logo institucional, fecha de generación, período consultado y usuario. `compras-stock` no tiene datos porque no existe módulo de compras/stock.

## Configuración

- El Administrador puede cargar nombre del sistema, saludos de mañana/tarde/noche, nombre de la institución, razón social, subtítulo, página web, teléfono, email, dirección, persona de contacto y logo (archivo de imagen de hasta 5 MB).
- El sistema arranca sin imagen: muestra la marca **IT / Solutions - Software**. Para reemplazarla, usá el único bloque **Logo de la institución**: presioná **Examinar** o hacé clic sobre el logo del panel *Datos de la institución*, arriba; elegí el archivo y guardá. La imagen se ve en el sidebar izquierdo.
- Desde ese mismo bloque podés **Quitar imagen** para volver a la marca por defecto. Arriba del formulario, Configuración muestra un panel de solo lectura *Datos de la institución* con el logo y la información guardada, y justo debajo indica la **versión actual del sistema** con su fecha de registro (1.12.0 · 30/11/2026). Esa misma referencia aparece en el sidebar, el encabezado y el dashboard.
- Los datos se guardan en Firestore y se muestran en el sidebar, el encabezado y el dashboard apenas se inicia sesión.
- `public/branding.json` solo aporta un valor inicial que se reemplaza con los datos de Firestore al iniciar sesión; el login no muestra ninguno de los dos.
- El documento pertenece siempre a la residencia del claim; no se puede “cambiar” de residencia desde la pantalla.
- **Usuarios** es una pantalla propia **`/usuarios`**, arriba de Configuración y con **Ayuda** abajo; **no** es una pestaña dentro de Configuración. Requiere `usuarios.ver`; crear/editar/eliminar requiere `usuarios.editar` + rol **Administrador** validado en el servidor.

## Registro de horas de desarrollo – IT Solutions

Ubicación: **Configuración → Control interno → Registro de horas de desarrollo**. Solo aparece para usuarios con el claim `itSolutions`; los clientes de la residencia no pueden verlo.

- **Para qué sirve:** control interno del tiempo invertido en desarrollo, personalización, modificación, correcciones, mantenimiento, actualización e investigación. No genera ventas, facturas, deudas, presupuestos, ingresos ni movimientos de caja.
- **Crear un proyecto:** escribí un nombre nuevo en *Proyecto o sistema* y guardá el primer registro; ese nombre queda en la lista desplegable para futuras cargas. Ejemplo: *Gestión Comercial*.
- **Registrar horas manualmente:** completá proyecto, fecha, horas de inicio/fin, módulo, actividad, descripción y observaciones. Usá *Calcular desde horarios* si querés la sugerencia de horas y minutos; podés corregirla antes de guardar.
- **Cronómetro:** *Iniciar tarea*, *Pausar*, *Reanudar* y *Finalizar*. El estado se guarda en Firestore y resiste una recarga. Al finalizar se guarda el tiempo acumulado y el registro se abre para revisarlo.
- **Modificar o eliminar:** botones *Editar* y *Eliminar* en el historial; la baja pide confirmación. Las tareas en curso se manejan desde el cronómetro.
- **Consultar el historial:** filtros por proyecto, fecha (desde/hasta), módulo y actividad; *Limpiar* restablece los filtros.
- **Horas por proyecto:** el bloque *Totales* muestra acumulados por proyecto, módulo y actividad, total general, resumen mensual y anual.
- **Valor de referencia:** en *Valor de referencia por hora* guardás el monto base, por ejemplo $40.000.
- **Valor estimativo:** referencia interna. Ejemplo: 180 h × $40.000 = $7.200.000. Se muestra siempre: *Valor estimativo del tiempo de desarrollo. Importe informativo interno, no constituye una operación comercial.*
- **Informes PDF:** *Generar informe PDF* descarga proyecto/período, detalle de actividades, horas, totales, valor estimativo y fecha de generación.
- **Acceso propio:** en *Control interno → Acceso IT propio* se crea un usuario IT con email y contraseña propios; solo un usuario IT puede hacerlo. En Ayuda aparece un acceso directo exclusivo para el desarrollador.
- **Pruebas generales:** el botón *Iniciar pruebas generales* precarga el cronómetro con módulo *Pruebas generales del sistema* y actividad *Mantenimiento*.
- **Actualizaciones y reportes:** el botón *Iniciar actualizaciones/reportes* precarga el módulo *Actualizaciones y reportes* y la actividad *Actualización* para dejar registrado el trabajo una vez actualizado el sistema.
- **Registro histórico inicial:** 28/11/2026, inicio 09:30, proyecto *Sistema de gestión y administración para residencias geriátricas (IT Solutions)*, actividad *Personalización*, finalización y duración pendientes; se puede editar para completarlos.

> Advertencia: esta herramienta permite conocer el tiempo invertido en cada desarrollo de software y calcular un valor económico estimativo. Los datos registrados son exclusivamente informativos y no generan operaciones comerciales ni afectan la administración del sistema.

## Licencia demo y activación final

- El sistema arranca en **modalidad demo**. IT Solutions configura la duración desde **Configuración → Control interno → Licencia de uso** (30 días por defecto).
- Mientras la demo está vigente se muestra un aviso con los días restantes. Al vencerse se bloquean las escrituras, pero la información ya cargada permanece en Firestore y puede consultarse.
- Para contratar la versión final, IT Solutions entrega al cliente una credencial de **usuario y contraseña**. El administrador la ingresa en **Configuración → Datos de la residencia → Activar versión final**.
- La activación solo cambia la modalidad de la licencia: **no borra ni reemplaza ningún dato** de la residencia.
- Las credenciales se guardan hasheadas, se validan en una Cloud Function y solo pueden usarse una vez; opcionalmente se restringen a una residencia.
- En versión final no hay vencimiento. El estado de la licencia se lee siempre desde Firestore, nunca del navegador.

## Novedades y entrega de turnos (PROMPT 02)
- `/novedades`: libro de novedades, clasificación, responsables, pendiente/en seguimiento/resuelta, adjuntos, historial, entrega/recepción. No borrado silencioso. `Cuidados` no sustituye.

## Incidentes (PROMPT 03)
- `/incidentes`: caídas, golpes, lesiones, descompensación, emergencia, cambio comportamiento, salida no programada; prioridad, notificación, correcciones, PDF. No protocolos automáticos.

## Agenda (PROMPT 04)
- `/agenda`: actividades, vistas, alertas, responsables, finalización, escalamiento. `Vencimiento documental`, `Visita`, `Consulta médica`, etc. No push.

## Documentación (PROMPT 05)
- `/documentos`: `documentosLegajo`, contratos, autorizaciones, consentimientos, médica, certificados, familiar, personal, adjuntos, vencimiento, acceso, historial, nivel. **No firma digital certificada**; `Aceptación/Conformidad` no es firma electrónica.

## Portal familiar (PROMPT 06)
- `/portal-familiares`: rol `Familiar`, opcional `portalFamiliaresHabilitado`, autorización/revocación `autorizacionesFamiliares`, permisos, info institucional, visitas, comunicaciones, notificaciones, documentación autorizada, trámites. `/portal-familiares-autorizaciones`. **No clínica/privado sin autorización + permiso.** **No firma certificada.**
- `Familiar` no `/dashboard`, no `/auditoria`, no `documentosLegajo`, no `Storage` raw.

## Planes individuales (PROMPT 09)
- `/planes-atencion`: `planesAtencion`, objetivos, actividades, frecuencia, responsables, seguimiento, revisión, historial, validación profesional, agenda/cuidados, cumplimiento. **No diagnósticos ni tratamientos automáticos.** Cuidador no valida.

## Auditoría (PROMPT 08 / 12)
- `/auditoria` admin `auditoria.ver`. **No editar/borrar.** Inicio/cierre sesión, altas/modificaciones, camas, indicaciones, medicación, cuidados si hay update, incidentes, economía, permisos, documentos acceso/modificación, PIA. `antes/despues`, usuario, `hora`, `registroAfectado`, filtros.

## Reglas rápidas de seguridad

- Nunca compartas tu contraseña ni dejes la sesión abierta en un equipo compartido.
- No ingreses datos de otra residencia ni intentes abrir enlaces copiados de otra cuenta.
- Ante un error de permiso, cerrá sesión, ingresá de nuevo y contactá al administrador si persiste.
