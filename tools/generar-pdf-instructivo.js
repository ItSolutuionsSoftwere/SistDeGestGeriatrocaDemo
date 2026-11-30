// Genera docs/INSTRUCTIVO_RESUMIDO.pdf: instructivo del sistema BIEN RESUMIDO + acceso admin.
// No usa Firebase, no despliega, no toca datos. Datos ficticios. Versión 1.12.0.
const fs = require('node:fs');
const path = require('node:path');
const { jsPDF } = require('jspdf');

const RAIZ = path.resolve(__dirname, '..');
const DOCS = path.join(RAIZ, 'docs');

const CONTENIDO = `# Instructivo resumido - Sistema de gestion para residencias geriatricas
Version 1.12.0 - IT Solutions. Datos ficticios; no usar datos reales/clinicos; no es historia clinica completa; no firma digital certificada; no produccion publicada.

@@CREDENCIALES_ADMIN@@

## ACCESO INICIAL - ADMINISTRADOR (DESTACADO)
- rol: Administrador | activo | residenciaId (p. ej. residencia-piloto) | permisos: [] -> tratado como TODOS
- Firebase Auth usa email internamente. El alias "Greriatrico.Admin.its" se resuelve a un email sintetico @geriatrico.test, p. ej. Greriatrico.Admin.its@geriatrico.test. Podes ingresar con o sin @. El claim "usuario" guarda usuarios.usuario = Greriatrico.Admin.its.
- La contraseña inicial es SOLO para el primer ingreso: CAMBIALA INMEDIATAMENTE. No hay usuarios demo. No existe Demo1234!. La contraseña NO se guarda en Firestore ni en auditoria; la gestiona Firebase Auth. No compartas secretos. No uses datos reales.
- Esta credencial solo funciona si el usuario existe en Firebase Auth del proyecto (o en el emulador con seed). Publicar la app NO crea el admin automaticamente.
- Login: pantalla generica; ingresa usuario/email + contraseña. "Recordarme" persiste en navegador; si no, termina al cerrar. "Olvidaste tu contraseña?" envia restablecimiento; mensaje neutral. Si cuenta inactiva, sin residencia o rol invalido -> bloqueo.
- Cerrar sesion: pie del sidebar y encabezado. Nombre/logo de residencia solo dentro del sistema.

## ROLES Y PERMISOS
- Administrador: todo, usuarios, configuracion, aprobaciones. Profesional: residentes, cuidados, indicaciones, medicacion, informes. Cuidador: residentes, cuidados, medicacion indicada. Administrativo: residentes, habitaciones/camas, personal, cargos/pagos, config lectura. Familiar: portal /portal-familiares opcional; NO panel admin; NO clinico/privado sin autorizacion + permiso; no claim itSolutions.
- Permisos reales vienen de custom claims. Cambio de rol -> cerrar e ingresar/recargar. permisos opcional; si falta O es [] se infiere del rol; lista no vacia puede restringir sin inventar permisos. Familiar no infiere permisos del panel. permisos server-validated. Familiar no admin. itSolutions solo IT.
- Sidebar: ... Usuarios (/usuarios) ARRIBA, Configuracion, Ayuda ABAJO. Campana de notificaciones internas (no push). Marca IT Solutions. Version + fecha.

## USUARIOS (/usuarios, Administrador)
- Crear usuario: nombre, usuario, email, contraseña (>=8), rol, permisos. Editar: nombre, usuario, email, nueva contraseña opcional (vacio no cambia), rol, permisos, activo. Admin propio: cambiar propio nombre/usuario/email/contraseña; NO eliminarse a si mismo ni degradarse/desactivarse. Admin otros: crear/editar/eliminar. No borra auditoria.
- Server-side: crearUsuario / actualizarUsuario / eliminarUsuario. Solo Administrador. Verifica residencia. revokeRefreshTokens. registrarAuditoria. usuarios/auditoria server-only. contraseña no persistida. residenciaId del claim.
- (IT Solutions) Control interno para licencia, no cliente. no relevante para admin comun.

## MODULOS (todo el instructivo resumido)
- Residentes /usuarios: alta minima, estado activo/inactivo, ingreso/egreso, busqueda, filtro. Ficha: datos + contactos responsables (alta/edicion/borrado). No cargar clinica innecesaria.
- Habitaciones / camas: crear habitacion numero/capacidad/estado; camas alta/estado; asignar/liberar residente. Asignacion ATOMICA. Familiar no.
- Personal: alta agentes datos laborales/rol/estado; turnos fecha/tipo/horario; licencias. Cualquier activo solicita; solo Administrador aprueba/rechaza.
- Cuidados /cuidados: por residente tipo, turno, observaciones/evolucion, fecha; quien registra automatico. Registros NO editables/borrables; corregir con nuevo registro aclaratorio. No reemplaza.
- Medicamentos: indicacion firmada por profesional (residente, farmaco, dosis, via, horario, indicador); sistema NO calcula/modifica. Administracion dosis administrada, resultado, observaciones, quien; confirmacion EXPLICITA; nunca automatica. Baja logica indicacion; contenido clinico no se reescribe. No campo resultado en prompts (ver nota MVP). No protocolos automaticos.
- Administracion economica /administracion: cargo por residente concepto/importe/vencimiento; pago vinculado a cargo pendiente; estado atomico; anular pendiente; recibo simple imprimible; solo residencia. compras/stock NO. No factura certificada. (Nota MVP: vencimiento documentado; modelo puede no tener fechaVencimiento.)
- Dashboard: hora real; saludo manana/tarde/noche editable Configuracion; nombre empresa (razon social o nombre institucion); nombre sistema; nombre usuario; residentes activos, ocupacion, saldo, cuidados/indicaciones segun permisos; residencia. nombreCompletoAdministrador.
- Informes /informes: filtrar; exportar CSV (BOM UTF-8 ; anti inyeccion), Excel .xls, PDF; nombre residencia, logo, fecha, periodo, usuario. Permisos+residencia. compras-stock vacio no existe. PDF simple no certificado.
- Novedades /novedades: libro, clasificacion, responsables, pendiente/en seguimiento/resuelta, adjuntos, historial, entrega/recepcion. No borrado silencioso. No sustituye cuidados.
- Incidentes /incidentes: caidas, golpes, lesiones, descompensacion, emergencia, cambio comportamiento, salida no programada; prioridad, notificacion, correcciones, PDF. No protocolos automaticos.
- Agenda /agenda: actividades, vistas, alertas, responsables, finalizacion, escalamiento. Vencimiento documental, Visita, Consulta medica. No push.
- Documental /documentos: documentosLegajo, contratos, autorizaciones, consentimientos, medica, certificados, familiar, personal, adjuntos, vencimiento, acceso, historial, nivel. No firma digital certificada; Aceptacion/Conformidad no es firma electronica. Storage por residencia; no raw Familiar. auditoria acceso.
- Planes individuales /planes-atencion: objetivos, actividades, frecuencia, responsables, seguimiento, revision, historial, validacion profesional, agenda/cuidados, cumplimiento. No diagnosticos/tratamientos automaticos. Cuidador no valida.
- Portal familiar /portal-familiares: rol Familiar, opcional portalFamiliaresHabilitado, autorizacion/revocacion autorizacionesFamiliares, permisos, info institucional, visitas, comunicaciones, notificaciones, documentacion autorizada, tramites. /portal-familiares-autorizaciones. No clinica/privado sin autorizacion+permiso. No firma certificada. Familiar no /dashboard /auditoria /usuarios /documentosLegajo raw. No datos de otra residencia.

## CONFIGURACION /configuracion (Administrador)
- nombreSistema, saludos manana/tarde/noche (vacio=default), nombre institucion, razonSocial, subtitulo, sitio, telefono, email, direccion, contacto, nombreCompletoAdministrador, logo imagen <=5MB (Storage), portalFamiliaresHabilitado, persistencia Firestore. Marca por defecto IT Solutions sin imagen; bloque Logo; Quitar imagen. Panel Datos institucion; version+fecha. Documento siempre residencia claim; no cambiar residencia. Datos en sidebar/encabezado/dashboard.
- Usuarios pantalla propia /usuarios (no pestana dentro). Requiere usuarios.ver; crear/editar/eliminar usuarios.editar+Administrador server.
- Licencia modalidad final LICENCIA_FINAL por defecto; sin doc final; demo solo explicita; banner demo solo si modalidad===demo; no banner demo por defecto. No publicar produccion. Control interno solo itSolutions (no cliente). Familiar no.
- (IT) no se detalla aqui; no es admin comun.

## AUDITORIA /auditoria (Administrador auditoria.ver)
- No editar/borrar. Inicio/cierre sesion, altas/modificaciones, camas, indicaciones, medicacion, cuidados si update, incidentes, economia, permisos, documentos acceso/modificacion, PIA. antes/despues, usuario, hora, registroAfectado, filtros. contraseña/secretos no se registran. Familiar no. auditoria write false server-only.
- Notificaciones internas no push.

## AYUDA /ayuda
- Instructivo completo + historial versiones. Contacto soporte IT Solutions - Desarrollo de software, WhatsApp, logo, 3517889788, wa.me/5493517889788. + datos contacto residencia. Admin inicial destacado (aqui tambien). No firma certificada. No 100%.

## SEGURIDAD RAPIDA
- Nunca compartas contraseña; no dejes sesion abierta en equipo compartido. No ingreses datos de otra residencia; no abras enlaces de otra cuenta. Ante error de permiso cerrar sesion, ingresar, contactar admin. residenciaId aislamiento A/B. rol/activo/permisos. no hardcoded admin en cliente. no REEMPLAZAR en efecto; firebaseConfigured rechaza vacio/REEMPLAZAR; useEmulators false prod; no produccion publicada; backup verificado pendiente; check:release/check:final; no datos reales/clinicos; no demo por defecto.

## PENDIENTES HONESTOS (no 100%)
- No publicacion produccion; no Firebase real configurado/authorizado; no backup verificado; check:final pendiente produccion. No FCM. No CSP prod. No CSP. No firma digital certificada. No historia clinica completa. No compras/stock. crearUsuario no atomico. registrosCuidados inmutable. camas pendiente. no full E2E/final humo. no certified signature. no P-III. No 100% garantizado.
- IT Solutions - Desarrollo de software - WhatsApp 3517889788 - wa.me/5493517889788
`;

function construirPdf(md) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ancho = doc.internal.pageSize.getWidth();
  let y = 16;
  let enCodigo = false;

  const nuevaPaginaSi = (altura) => { if (y + altura > 282) { doc.addPage(); y = 16; } };

  // Recuadro destacado con las credenciales iniciales del administrador.
  const cajaCredenciales = () => {
    const x = 14;
    const w = ancho - 28;
    const alto = 42;
    const pad = 7;
    nuevaPaginaSi(alto);
    doc.setFillColor(250, 240, 231);
    doc.setDrawColor(163, 76, 51);
    doc.setLineWidth(0.5);
    doc.roundedRect(x, y, w, alto, 2.5, 2.5, 'FD');
    doc.setFillColor(163, 76, 51);
    doc.rect(x, y, 3, alto, 'F');

    let cy = y + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(135, 58, 40);
    doc.text('Acceso administrador inicial', x + pad, cy);

    cy += 8.5;
    doc.setFontSize(11);
    doc.setTextColor(55, 42, 34);
    doc.text('Usuario: Greriatrico.Admin.its', x + pad, cy);
    cy += 6.5;
    doc.text('Contraseña: Geriatrico2026', x + pad, cy);

    cy += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(93, 68, 54);
    const nota = 'También podés ingresar con el email interno: Greriatrico.Admin.its@geriatrico.test (Firebase lo normaliza a minúsculas).';
    const lineasNota = doc.splitTextToSize(nota, w - pad * 2);
    doc.text(lineasNota, x + pad, cy);

    y += alto + 5;
  };
  const escribir = (texto, o = {}) => {
    const { size = 9, bold = false, color = [55, 42, 34], indent = 0, espacio = 2.4 } = o;
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lineas = doc.splitTextToSize(String(texto || ''), ancho - 28 - indent);
    const altura = lineas.length * (size * 0.42) + espacio;
    nuevaPaginaSi(altura);
    doc.text(lineas, 14 + indent, y);
    y += altura;
  };

  for (const orig of md.split('\n')) {
    const linea = orig.replace(/\s+$/, '');
    if (linea.startsWith('```')) { enCodigo = !enCodigo; continue; }
    if (linea === '@@CREDENCIALES_ADMIN@@') { cajaCredenciales(); continue; }
    if (!linea.trim()) { y += 1.5; continue; }
    if (linea.startsWith('# ')) escribir(linea.slice(2), { size: 15, bold: true, color: [135, 58, 40], espacio: 6 });
    else if (linea.startsWith('## ')) escribir(linea.slice(3), { size: 11.5, bold: true, color: [135, 58, 40], espacio: 4 });
    else if (linea.startsWith('### ')) escribir(linea.slice(4), { size: 10.5, bold: true, color: [93, 68, 54], espacio: 3 });
    else if (linea.startsWith('- ')) escribir('- ' + linea.slice(2), { size: 8.7, indent: 3, espacio: 1.6 });
    else if (linea.startsWith('> ')) escribir(linea.slice(2), { size: 8.7, color: [135, 58, 40], indent: 3, espacio: 1.6 });
    else if (enCodigo) escribir(linea, { size: 8, color: [93, 68, 54], indent: 3, espacio: 1 });
    else escribir(linea, { size: 9, espacio: 2.2 });
  }

  const paginas = doc.getNumberOfPages();
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(118, 90, 73);
    doc.text(`Instructivo resumido - Sistema geriatrico - IT Solutions - 1.12.0 - Pagina ${p}/${paginas}`, 14, 290);
  }
  return doc;
}

const pdf = construirPdf(CONTENIDO);
const destino = path.join(DOCS, 'INSTRUCTIVO_RESUMIDO.pdf');
fs.mkdirSync(DOCS, { recursive: true });
fs.writeFileSync(destino, Buffer.from(pdf.output('arraybuffer')));
console.log('PDF generado:', destino, '- paginas:', pdf.getNumberOfPages());
