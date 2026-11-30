import { FECHA_VERSION_SISTEMA, VERSION_SISTEMA } from '../../core/version';

export interface SeccionManual {
  titulo: string;
  parrafos: string[];
  items?: string[];
}

export interface Novedad {
  version: string;
  fecha: string;
  titulo: string;
  cambios: string[];
}

export interface ContactoSoporte {
  nombre: string;
  descripcion: string;
  telefono: string;
  telefonoLink: string;
  whatsapp: string;
  logo?: string;
}

export const CONTACTO_SOPORTE: ContactoSoporte = {
  nombre: 'IT Solutions - Desarrollo de software',
  descripcion: 'WhatsApp · logo',
  telefono: '3517889788',
  telefonoLink: '+543517889788',
  whatsapp: '5493517889788',
  logo: 'WhatsApp / logo IT Solutions',
};

export const SECCIONES_MANUAL: readonly SeccionManual[] = [
  {
    titulo: 'Acceso',
    parrafos: [
      'ADMINISTRADOR INICIAL (ENTORNO FINAL/EMULADOR, DATOS FICTICIOS): Usuario Greriatrico.Admin.its · Contraseña inicial Geriatrico2026 · rol Administrador. Cámbiala inmediatamente; no compartas secretos; la contraseña no se guarda en Firestore ni en auditoría.',
      'Ingresá con correo electrónico y contraseña. Si marcás Recordarme, la sesión permanece en el navegador; si no, termina al cerrar la pestaña.',
      '¿Olvidaste tu contraseña? envía un correo de restablecimiento. Por seguridad, el mensaje es neutral aunque el correo no esté registrado.',
      'El login es genérico: el nombre y el logo de la residencia aparecen recién dentro del sistema. Cerrá sesión desde el pie del sidebar.',
      'Si la cuenta está inactiva, no tiene residencia asignada o el rol no es válido, el acceso se bloquea y hay que contactar al administrador.',
    ],
  },
  {
    titulo: 'Roles y permisos',
    parrafos: [
      'Los permisos reales vienen de los custom claims de Firebase. Si cambia el rol, cerrá sesión e ingresá de nuevo para refrescar el token.',
      'Si una opción no aparece en el menú, tu perfil no tiene ese permiso.',
    ],
    items: [
      'Administrador: todo el sistema, usuarios, configuración y aprobaciones.',
      'Profesional: residentes, cuidados, indicaciones, administración de medicamentos e informes.',
      'Cuidador: residentes, cuidados y administración de medicamentos indicados.',
      'Administrativo: residentes, habitaciones/camas, personal, cargos/pagos y configuración de solo lectura.',
    ],
  },
  {
    titulo: 'Residentes y contactos',
    parrafos: [
      'Altas con datos mínimos, estado (activo/inactivo), ingreso/egreso, búsqueda y filtro por estado.',
      'La ficha del residente permite cargar, editar y borrar contactos responsables. No cargues datos clínicos innecesarios: este MVP no es una historia clínica completa.',
    ],
  },
  {
    titulo: 'Habitaciones y camas',
    parrafos: [
      'Creá habitaciones con número, capacidad y estado. En el detalle podés agregar camas, cambiar su estado y asignar o liberar residentes.',
      'La asignación es atómica: si falla, no queda una cama ocupada sin residente ni un residente sin cama.',
    ],
  },
  {
    titulo: 'Personal',
    parrafos: [
      'Alta de agentes con datos laborales, rol interno y estado. La ficha individual registra turnos (fecha, tipo y horario) y licencias.',
      'Cualquier miembro activo puede solicitar una licencia; solo el Administrador la aprueba o la rechaza.',
    ],
  },
  {
    titulo: 'Cuidados',
    parrafos: [
      'Registrá por residente el tipo, el turno, las observaciones o la evolución y la fecha.',
      'El sistema guarda automáticamente quién registró el cuidado. Los registros no se editan ni se borran: para corregir, cargá un nuevo registro aclaratorio.',
    ],
  },
  {
    titulo: 'Medicamentos',
    parrafos: [
      'La indicación la firma un profesional con residente, fármaco, dosis, vía, horario y profesional indicador. El sistema no calcula ni modifica la indicación.',
      'La administración registra la dosis administrada, el resultado, las observaciones y quién la administró. Requiere confirmación explícita: nunca se marca automáticamente.',
      'Una indicación puede darse de baja lógicamente; su contenido clínico no se reescribe.',
    ],
  },
  {
    titulo: 'Administración económica',
    parrafos: [
      'Cargá un cargo por residente con concepto, importe y vencimiento. Registrá un pago vinculado a un cargo pendiente; el estado se actualiza de forma atómica.',
      'Podés anular un cargo pendiente y emitir un recibo simple imprimible. Solo se ven los cargos y pagos de la residencia de la sesión.',
    ],
  },
  {
    titulo: 'Dashboard e informes',
    parrafos: [
      'El dashboard muestra la hora en tiempo real y un saludo con el nombre de la empresa y el nombre del sistema.',
      'El saludo de mañana, tarde y noche se edita en Configuración → Saludos de la pantalla principal. Si se deja vacío, se usa el texto por defecto.',
      'Los datos de la institución contratante se consultan en Configuración → Datos de la residencia.',
      'El nombre del sistema se edita en Configuración → Nombre del sistema y se actualiza en el saludo sin recargar.',
      'El dashboard muestra residentes activos, ocupación, saldo pendiente, cuidados e indicaciones según tus permisos.',
      'En Informes podés filtrar listados y exportar CSV con BOM UTF-8 y separador «;». La exportación respeta permisos y residencia.',
    ],
  },
  {
    titulo: 'Configuración',
    parrafos: [
      'El Administrador puede cargar el nombre del sistema, los saludos de mañana/tarde/noche, nombre de la institución, razón social, subtítulo, página web, teléfono, email, dirección, persona de contacto y logo (imagen de hasta 5 MB).',
      'El sistema arranca sin imagen: muestra la marca *IT / Solutions - Software*. Para reemplazarla, usá el único bloque *Logo de la institución*: presioná *Examinar* o hacé clic sobre el logo del panel *Datos de la institución*, arriba; elegí el archivo y guardá.',
      'Desde ese mismo bloque podés *Quitar imagen* para volver a la marca por defecto. Arriba del formulario hay un panel *Datos de la institución* que muestra el logo y toda la información guardada, y justo debajo se indica la versión actual del sistema con su fecha. La misma referencia aparece en el sidebar, el encabezado y el dashboard.',
      'Los datos se guardan en Firestore y se muestran en el sidebar, el encabezado y el dashboard apenas se inicia sesión.',
      'El documento pertenece siempre a la residencia del claim: no se puede cambiar de residencia desde la pantalla.',
      'En la pestaña Usuarios y permisos se dan de alta, editan y desactivan los usuarios de la residencia. Solo aparece si tu perfil tiene el permiso usuarios.ver.',
      'La pestaña *Control interno* aparece solo para IT Solutions y contiene el registro de horas de desarrollo.',
    ],
  },
  {
    titulo: 'Apariencia',
    parrafos: [
      'El sistema usa un único tema cálido en login, menú, formularios, tablas e informes.',
      'No hay selector de tema ni modo oscuro, y no se guarda ninguna preferencia visual en el navegador.',
    ],
  },
  {
    titulo: 'Registro de horas de desarrollo – IT Solutions',
    parrafos: [
      'Herramienta interna para conocer el tiempo invertido en crear, personalizar, modificar, corregir, mantener y actualizar los sistemas de IT Solutions.',
      'Se abre desde Configuración → Control interno → Registro de horas de desarrollo. Solo aparece para usuarios autorizados de IT Solutions; ningún cliente del sistema puede ver estos datos.',
      'El primer antecedente histórico quedó cargado con fecha 28/11/2026, inicio 09:30, proyecto "Sistema de gestión y administración para residencias geriátricas (IT Solutions)", actividad "Personalización" y finalización pendiente.',
    ],
    items: [
      '1. Para qué sirve: lleva un control interno del tiempo de desarrollo. No genera ventas, facturas, deudas, presupuestos, ingresos ni movimientos de caja.',
      '2. Crear un proyecto: escribí un nombre nuevo en el campo *Proyecto o sistema* y guardá el primer registro. Ese nombre queda disponible en la lista para futuras cargas; por ejemplo "Gestión Comercial".',
      '3. Registrar horas manualmente: completá proyecto, fecha, hora de inicio y finalización, módulo, actividad, descripción y observaciones. Podés cargar horas y minutos a mano o apretar *Calcular desde horarios* y corregir el resultado antes de guardar.',
      '4. Cronómetro: completá los datos y apretá *Iniciar tarea*. Podés *Pausar*, *Reanudar* y *Finalizar*. El estado queda en Firestore, por lo que sobrevive a una recarga de pantalla; al finalizar se guarda el tiempo acumulado y se abre el registro para revisarlo o corregirlo.',
      '5. Modificar o eliminar: en el historial usá *Editar* o *Eliminar*. La eliminación pide confirmación. Los registros en curso se gestionan desde el cronómetro, no desde *Editar*.',
      '6. Consultar el historial: usá los filtros por proyecto, fecha (desde/hasta), módulo y tipo de actividad; *Limpiar* restablece todos.',
      '7. Consultar horas por proyecto: el bloque *Totales* muestra minutos acumulados por proyecto, módulo y actividad, más el total general, el resumen mensual y el anual.',
      '8. Configurar el valor de referencia: en *Valor de referencia por hora* ingresá el monto de hora de desarrollo, por ejemplo $40.000, y guardalo.',
      '9. Interpretar el valor estimativo: es una referencia interna. Ejemplo: 180 horas × $40.000 = $7.200.000. Siempre se muestra la aclaración *Valor estimativo del tiempo de desarrollo. Importe informativo interno, no constituye una operación comercial.*',
      '10. Generar informes PDF: apretá *Generar informe PDF* para descargar proyecto o período, detalle de actividades, horas, totales, valor estimativo y fecha de generación.',
      '11. Acceso propio: en *Control interno → Acceso IT propio* podés crear tu usuario con tu email y contraseña; solo un usuario IT puede hacerlo.',
      '12. En Ayuda aparece un acceso directo a este módulo solo cuando la sesión pertenece al desarrollador del sistema.',
      '13. Para pruebas generales usá *Iniciar pruebas generales*: precarga proyecto, módulo *Pruebas generales del sistema* y actividad *Mantenimiento*.',
      '14. Para actualizaciones y reportes usá *Iniciar actualizaciones/reportes*: precarga el módulo *Actualizaciones y reportes* y la actividad *Actualización*, y deja constancia del trabajo una vez actualizado el sistema.',
      'Advertencia: Esta herramienta permite conocer el tiempo invertido en cada desarrollo de software y calcular un valor económico estimativo. Los datos registrados son exclusivamente informativos y no generan operaciones comerciales ni afectan la administración del sistema.',
    ],
  },
  {
    titulo: 'Licencia demo y activación final',
    parrafos: [
      'El sistema puede funcionar en modalidad demo por un período limitado. IT Solutions configura la duración (30 días por defecto) desde Configuración → Control interno → Licencia de uso.',
      'Vencido el período, se bloquean las escrituras de la residencia, pero los datos cargados siguen guardados en Firestore y se pueden consultar.',
      'Para pasar a la versión final, el administrador de la residencia ingresa en Configuración → Datos de la residencia la credencial de usuario y contraseña entregada por IT Solutions y presiona *Activar versión final*.',
    ],
    items: [
      '1. La activación no borra ni reemplaza residentes, cuidados, medicamentos, administración ni registros de horas: solo cambia la modalidad de la licencia.',
      '2. Las credenciales las crea IT Solutions en *Control interno*; la contraseña se guarda hasheada y se valida en una Cloud Function.',
      '3. Una credencial solo se puede usar una vez y puede restringirse a una residencia concreta.',
      '4. El estado de la licencia se lee desde Firestore: no depende del navegador ni de la fecha del equipo.',
      '5. En versión final no hay vencimiento; en demo se muestra un aviso con los días restantes.',
      '6. Si la demo vence, contactá a IT Solutions para recibir la credencial de activación; no hace falta volver a cargar los datos.',
    ],
  },
  {
    titulo: 'Reglas rápidas de seguridad',
    parrafos: [
      'Nunca compartas tu contraseña ni dejes la sesión abierta en un equipo compartido.',
      'No ingreses datos de otra residencia ni abras enlaces copiados de otra cuenta. Ante un error de permiso, cerrá sesión, ingresá de nuevo y contactá al administrador si persiste.',
    ],
  },
];

export const NOVEDADES: readonly Novedad[] = [
  {
    version: VERSION_SISTEMA,
    fecha: FECHA_VERSION_SISTEMA,
    titulo: 'Auditoría final y preparación comercial (PROMPT 12)',
    cambios: [
      'Auditoría integral, matriz de pruebas, documentación técnica y manual actualizados; versión 1.12.0.',
      'Corrección crítica: `permisos: []` ya no deja sin acceso; se infiere del rol si no hay lista explícita no vacía.',
      'Informe y evidencias en `docs/AUDITORIA_FINAL_PROMPT12.md`, `docs/MATRIZ_PRUEBAS_PROMPT12.md`, `docs/REGISTRO_VERSION_PROMPT12.md`, `CHANGELOG.md`.',
      'No se declara sistema completamente terminado; no se publica en producción; backups y pendientes documentados.',
    ],
  },
  {
    version: '1.11.0',
    fecha: '28/11/2026',
    titulo: 'Registro de horas de desarrollo',
    cambios: [
      'Nueva sección *Configuración → Control interno → Registro de horas de desarrollo*, de uso exclusivo de IT Solutions.',
      'Carga manual, cronómetro persistente, historial con filtros, resúmenes y valor económico estimativo informativo.',
      'Informes PDF con el detalle de actividades, totales y la aclaración de uso interno.',
      'Modalidad demo con vencimiento y activación de versión final mediante credencial de usuario y contraseña, sin perder los datos del cliente.',
    ],
  },
  {
    version: '1.10.0',
    fecha: FECHA_VERSION_SISTEMA,
    titulo: 'Marca por defecto y logo en una sola opción',
    cambios: [
      'El sistema arranca sin imagen de residencia: muestra la marca *IT / Solutions - Software* acorde al tema cálido.',
      'Configuración tiene un solo bloque *Logo de la institución* con *Examinar* y *Quitar imagen*, sin vista previa duplicada; en ese espacio se muestra la versión y la fecha, también visibles en sidebar, encabezado y dashboard.',
    ],
  },
  {
    version: '1.9.0',
    fecha: '2026-11',
    titulo: 'Botones y carga de imagen',
    cambios: [
      'Los botones de acción usan un estilo cálido uniforme en todo el sistema.',
      'La imagen de la residencia se carga con el botón Examinar imagen y se ve en el sidebar después de guardar.',
    ],
  },
  {
    version: '1.8.0',
    fecha: '2026-11',
    titulo: 'Saludos personalizables',
    cambios: [
      'Los textos de mañana, tarde y noche se editan desde Configuración.',
      'El saludo de la pantalla principal incluye el nombre de la empresa (razón social o nombre de la institución).',
    ],
  },
  {
    version: '1.7.0',
    fecha: '2026-11',
    titulo: 'Datos de la institución contratante',
    cambios: [
      'El logo se carga desde Configuración y se muestra en el menú, el encabezado y el dashboard.',
      'Se agregaron razón social, página web y persona de contacto, junto a teléfono, email y dirección.',
      'Dentro de Configuración se muestra un panel con los datos de la institución, arriba del formulario editable.',
    ],
  },
  {
    version: '1.6.0',
    fecha: '2026-11',
    titulo: 'Saludo y hora en el dashboard',
    cambios: [
      'El dashboard muestra la hora en tiempo real y un saludo según el momento del día con el nombre del sistema.',
      'El nombre del sistema se puede cambiar desde Configuración y se refleja en el saludo.',
    ],
  },
  {
    version: '1.5.0',
    fecha: '2026-11',
    titulo: 'Tema cálido único y accesos rápidos',
    cambios: [
      'Tema cálido único aplicado a todo el sistema, con tonos más templados y profesionales.',
      'Los accesos rápidos del dashboard usan el mismo estilo de botones que el resto del sistema.',
      'Configuración se reubicó entre Ayuda y Usuarios, y Usuarios pasó a gestionarse dentro de Configuración.',
    ],
  },
  {
    version: '1.4.0',
    fecha: '2026-11',
    titulo: 'Ayuda, contacto y navegación',
    cambios: [
      'Nueva opción Ayuda con el instructivo completo y el historial de versiones.',
      'Contacto por WhatsApp en el encabezado y dentro de Ayuda.',
      'La opción Cerrar sesión (Salir) está al pie del sidebar y también en el encabezado.',
    ],
  },
  {
    version: '1.3.0',
    fecha: '2026-11',
    titulo: 'Identidad en el encabezado',
    cambios: [
      'Identificación de IT Solutions Software arriba a la derecha del sistema.',
      'Se retiró el modo oscuro: la interfaz usa siempre la paleta cálida.',
    ],
  },
  {
    version: '1.2.0',
    fecha: '2026-11',
    titulo: 'Branding de la residencia',
    cambios: [
      'Nombre y logo de la residencia visibles solo dentro del sistema.',
      'Carga manual del logo desde Configuración.',
    ],
  },
  {
    version: '1.1.0',
    fecha: '2026-11',
    titulo: 'Seguridad y aislamiento',
    cambios: [
      'La sesión se construye desde custom claims de Firebase.',
      'Reglas de Firestore y Storage por residencia.',
    ],
  },
  {
    version: '1.0.0',
    fecha: '2026-11',
    titulo: 'MVP inicial',
    cambios: [
      'Módulos de residentes, habitaciones, personal, cuidados, medicamentos, administración e informes.',
      'Auditoría de acciones y estados de carga, error y vacío.',
    ],
  },
];
