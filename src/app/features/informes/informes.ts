import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { jsPDF } from 'jspdf';
import { AuthService } from '../../core/auth/auth.service';
import { BrandingService } from '../../core/services/branding.service';
import { StateView } from '../../shared/components/state-view/state-view';
import { AdministracionService } from '../administracion/administracion.service';
import { MovimientoEconomico } from '../administracion/movimiento.model';
import { CuidadosService } from '../cuidados/cuidados.service';
import { RegistroCuidado } from '../cuidados/cuidado.model';
import { Cama, Habitacion } from '../habitaciones/habitacion.model';
import { HabitacionesService } from '../habitaciones/habitaciones.service';
import { AdministracionMedicacion, IndicacionMedicacion } from '../medicamentos/medicamento.model';
import { MedicamentosService } from '../medicamentos/medicamentos.service';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { Personal, Turno } from '../personal/personal.model';
import { PersonalService } from '../personal/personal.service';
import { Incidente } from '../incidentes/incidente.model';
import { IncidentesService } from '../incidentes/incidentes.service';
import { Actividad } from '../agenda/actividad.model';
import { AgendaService } from '../agenda/agenda.service';
import { Documento } from '../documental/documento.model';
import { DocumentalService } from '../documental/documental.service';
import { SolicitudVisita } from '../portal-familiares/portal-familiar.model';
import { PortalFamiliaresService } from '../portal-familiares/portal-familiares.service';
import { PlanAtencion } from '../planes-atencion/plan-atencion.model';
import { PlanAtencionService } from '../planes-atencion/plan-atencion.service';
import { aCsv, aExcel, ColumnaInforme, FilaInforme, TipoInforme } from './informe.model';

interface OpcionInforme { valor: TipoInforme; etiqueta: string; }

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [StateView],
  templateUrl: './informes.html',
  styleUrl: './informes.css',
})
export class Informes implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);
  private readonly residentesService = inject(ResidentesService);
  private readonly habitacionesService = inject(HabitacionesService);
  private readonly administracionService = inject(AdministracionService);
  private readonly cuidadosService = inject(CuidadosService);
  private readonly medicamentosService = inject(MedicamentosService);
  private readonly personalService = inject(PersonalService);
  private readonly incidentesService = inject(IncidentesService);
  private readonly agendaService = inject(AgendaService);
  private readonly documentalService = inject(DocumentalService);
  private readonly portalService = inject(PortalFamiliaresService);
  private readonly planesService = inject(PlanAtencionService);

  readonly tipo = signal<TipoInforme>('residentes');
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly desde = signal('');
  readonly hasta = signal('');
  readonly residenteFiltro = signal('');
  readonly empleadoFiltro = signal('');
  readonly categoriaFiltro = signal('');
  readonly estadoFiltro = signal('');
  readonly usuarioGenerador = computed(() => this.auth.usuario()?.nombre || '—');
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly nombreSistema = computed(() => this.branding.datos().nombreSistema);
  readonly logoUrl = computed(() => this.branding.urlLogo || this.branding.datos().logoUrl || '');

  readonly residentes = signal<Residente[]>([]);
  readonly habitaciones = signal<Habitacion[]>([]);
  readonly camas = signal<Cama[]>([]);
  readonly movimientos = signal<MovimientoEconomico[]>([]);
  readonly cuidados = signal<RegistroCuidado[]>([]);
  readonly indicaciones = signal<IndicacionMedicacion[]>([]);
  readonly administraciones = signal<AdministracionMedicacion[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly turnos = signal<Turno[]>([]);
  readonly incidentes = signal<Incidente[]>([]);
  readonly agenda = signal<Actividad[]>([]);
  readonly documentos = signal<Documento[]>([]);
  readonly visitas = signal<SolicitudVisita[]>([]);
  readonly planes = signal<PlanAtencion[]>([]);

  private readonly verResidentes = computed(() => this.auth.tienePermiso('residentes.ver'));
  private readonly verHabitaciones = computed(() => this.auth.tienePermiso('habitaciones.ver'));
  private readonly verAdministracion = computed(() => this.auth.tienePermiso('administracion.ver'));
  private readonly verCuidados = computed(() => this.auth.tienePermiso('cuidados.ver'));
  private readonly verMedicamentos = computed(() => this.auth.tienePermiso('medicamentos.ver'));
  private readonly verPersonal = computed(() => this.auth.tienePermiso('personal.ver'));
  private readonly verIncidentes = computed(() => this.auth.tienePermiso('incidentes.ver'));
  private readonly verAgenda = computed(() => this.auth.tienePermiso('agenda.ver'));
  private readonly verDocumentos = computed(() => this.auth.tienePermiso('documentos.ver'));
  private readonly verPortal = computed(() => this.auth.tienePermiso('portal-familiares.admin'));

  readonly opciones = computed<OpcionInforme[]>(() => {
    const lista: OpcionInforme[] = [];
    if (this.verResidentes()) lista.push(
      { valor: 'residentes', etiqueta: 'Residentes' },
      { valor: 'ingresos', etiqueta: 'Ingresos de residentes' },
      { valor: 'egresos', etiqueta: 'Egresos de residentes' });
    if (this.verHabitaciones()) lista.push({ valor: 'ocupacion', etiqueta: 'Ocupación' });
    if (this.verCuidados()) lista.push(
      { valor: 'cuidados', etiqueta: 'Cuidados' },
      { valor: 'evolucion', etiqueta: 'Evolución' },
      { valor: 'alimentacion', etiqueta: 'Alimentación' });
    if (this.verMedicamentos()) lista.push({ valor: 'medicacion', etiqueta: 'Medicación administrada' });
    if (this.verAgenda()) lista.push(
      { valor: 'controles-pendientes', etiqueta: 'Controles pendientes' },
      { valor: 'actividades', etiqueta: 'Actividades' });
    if (this.verIncidentes()) lista.push({ valor: 'incidentes', etiqueta: 'Incidentes' });
    if (this.verPortal()) lista.push({ valor: 'visitas', etiqueta: 'Visitas' });
    if (this.verPersonal()) lista.push({ valor: 'personal', etiqueta: 'Personal' }, { valor: 'turnos', etiqueta: 'Turnos' });
    if (this.verDocumentos()) lista.push({ valor: 'documentacion', etiqueta: 'Documentación' });
    if (this.verAdministracion()) lista.push(
      { valor: 'cargos', etiqueta: 'Cargos' },
      { valor: 'pagos', etiqueta: 'Pagos' },
      { valor: 'finanzas', etiqueta: 'Administración y finanzas' });
    lista.push({ valor: 'compras-stock', etiqueta: 'Compras y stock (sin módulo persistido)' });
    return lista;
  });

  readonly columnas = computed<ColumnaInforme[]>(() => {
    switch (this.tipo()) {
      case 'residentes': return [c('apellido','Apellido y nombre'),c('dni','DNI'),c('estado','Estado'),c('ingreso','Ingreso'),c('egreso','Egreso'),c('habitacion','Habitación')];
      case 'ingresos': return [c('fecha','Ingreso'),c('residente','Residente'),c('dni','DNI'),c('estado','Estado'),c('habitacion','Habitación')];
      case 'egresos': return [c('fecha','Egreso'),c('residente','Residente'),c('dni','DNI'),c('estado','Estado'),c('habitacion','Habitación')];
      case 'ocupacion': return [c('numero','Habitación'),c('capacidad','Capacidad'),c('camas','Camas'),c('ocupadas','Ocupadas'),c('disponibles','Disponibles'),c('estado','Estado')];
      case 'cuidados': case 'evolucion': case 'alimentacion': return [c('fecha','Fecha'),c('residente','Residente'),c('tipo','Categoría'),c('turno','Turno'),c('observaciones','Observaciones'),c('evolucion','Evolución'),c('empleado','Registrado por')];
      case 'medicacion': return [c('fecha','Fecha y hora'),c('residente','Residente'),c('medicamento','Medicamento'),c('dosis','Dosis'),c('horario','Horario prog.'),c('estado','Confirmado'),c('empleado','Administra/confirma')];
      case 'controles-pendientes': return [c('fecha','Fecha'),c('residente','Residente'),c('categoria','Categoría'),c('titulo','Título'),c('estado','Estado'),c('empleado','Responsable')];
      case 'incidentes': return [c('codigo','Código'),c('fecha','Fecha y hora'),c('residente','Residente'),c('tipo','Categoría'),c('lugar','Lugar'),c('prioridad','Prioridad'),c('estado','Estado'),c('empleado','Registrado por')];
      case 'visitas': return [c('fecha','Fecha'),c('residente','Residente'),c('familiar','Familiar'),c('hora','Horario'),c('estado','Estado'),c('empleado','Empleado')];
      case 'personal': return [c('apellido','Apellido y nombre'),c('categoria','Rol interno'),c('estado','Estado'),c('email','Email'),c('telefono','Teléfono')];
      case 'turnos': return [c('fecha','Fecha'),c('empleado','Empleado'),c('categoria','Turno'),c('hora','Horario'),c('notas','Notas')];
      case 'actividades': return [c('fecha','Fecha'),c('hora','Hora'),c('titulo','Título'),c('categoria','Categoría'),c('residente','Residente'),c('empleado','Responsable'),c('estado','Estado')];
      case 'documentacion': return [c('titulo','Título'),c('categoria','Tipo'),c('sujeto','Sujeto'),c('estado','Estado'),c('vencimiento','Vencimiento'),c('nivelAcceso','Nivel'),c('empleado','Cargado/modificado')];
      case 'cargos': return [c('residente','Residente'),c('concepto','Concepto'),c('monto','Monto'),c('estado','Estado'),c('fecha','Fecha'),c('empleado','Registrado por')];
      case 'pagos': return [c('residente','Residente'),c('concepto','Concepto'),c('monto','Monto'),c('metodo','Método'),c('recibo','Recibo'),c('fecha','Fecha'),c('empleado','Confirmado por')];
      case 'finanzas': return [c('fecha','Fecha'),c('tipo','Tipo'),c('residente','Residente'),c('concepto','Concepto'),c('monto','Monto'),c('estado','Estado'),c('empleado','Registrado por')];
      case 'compras-stock': return [c('aviso','Aviso')];
    }
  });

  readonly filasBase = computed<FilaInforme[]>(() => this.calcularFilas());
  readonly categorias = computed(() => unico(this.filasBase().map((f) => f['categoria'] || f['tipo']).filter(Boolean)));
  readonly estados = computed(() => unico(this.filasBase().map((f) => f['estado']).filter(Boolean)));
  readonly empleados = computed(() => this.personal().map((p) => `${p.apellido}, ${p.nombre}`).sort());
  readonly filas = computed<FilaInforme[]>(() => {
    const desde = this.desde(); const hasta = this.hasta();
    const residente = this.residenteFiltro(); const empleado = this.empleadoFiltro().toLowerCase();
    const categoria = this.categoriaFiltro(); const estado = this.estadoFiltro();
    return this.filasBase().filter((f) => {
      const fecha = (f['fecha'] || f['ingreso'] || f['egreso'] || '').slice(0, 10);
      return (!desde || !fecha || fecha >= desde) && (!hasta || !fecha || fecha <= hasta) &&
        (!residente || f['residenteId'] === residente) &&
        (!empleado || (f['empleado'] || '').toLowerCase().includes(empleado)) &&
        (!categoria || (f['categoria'] || f['tipo'] || '') === categoria) &&
        (!estado || (f['estado'] || '') === estado);
    });
  });

  ngOnInit(): void { void this.cargar(); }

  async cargar(): Promise<void> {
    this.cargando.set(true); this.error.set('');
    try {
      const tareas: Promise<unknown>[] = [];
      if (this.verResidentes()) tareas.push(this.residentesService.listar().then((v) => this.residentes.set(v)));
      if (this.verHabitaciones()) {
        tareas.push(this.habitacionesService.listar().then((v) => this.habitaciones.set(v)));
        tareas.push(this.habitacionesService.listarTodasLasCamas().then((v) => this.camas.set(v)));
      }
      if (this.verAdministracion()) tareas.push(this.administracionService.listar().then((v) => this.movimientos.set(v)));
      if (this.verCuidados()) tareas.push(this.cuidadosService.listar().then((v) => this.cuidados.set(v)));
      if (this.verMedicamentos()) {
        tareas.push(this.medicamentosService.listarIndicaciones().then((v) => this.indicaciones.set(v)));
        tareas.push(this.medicamentosService.listarAdministraciones().then((v) => this.administraciones.set(v)));
      }
      if (this.verPersonal()) {
        tareas.push(this.personalService.listar().then((v) => this.personal.set(v)));
        tareas.push(this.personalService.listarTodosLosTurnos().then((v) => this.turnos.set(v)));
      }
      if (this.verIncidentes()) tareas.push(this.incidentesService.listar().then((v) => this.incidentes.set(v)));
      if (this.verAgenda()) tareas.push(this.agendaService.listar().then((v) => this.agenda.set(v)));
      if (this.verDocumentos()) tareas.push(this.documentalService.listar().then((v) => this.documentos.set(v)));
      if (this.verPortal()) tareas.push(this.portalService.listarVisitasAdmin().then((v) => this.visitas.set(v)));
      if (this.auth.tienePermiso('planes.ver')) tareas.push(this.planesService.listar().then((v) => this.planes.set(v)));
      await Promise.all(tareas);
      if (!this.opciones().some((o) => o.valor === this.tipo())) this.tipo.set(this.opciones()[0]?.valor ?? 'residentes');
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.cargando.set(false); }
  }

  limpiarFiltros(): void { this.desde.set(''); this.hasta.set(''); this.residenteFiltro.set(''); this.empleadoFiltro.set(''); this.categoriaFiltro.set(''); this.estadoFiltro.set(''); }

  exportarCsv(): void { descargar(`informe-${this.tipo()}.csv`, aCsv(this.columnas(), this.filas(), this.metadatos()), 'text/csv;charset=utf-8;'); }
  exportarExcel(): void { descargar(`informe-${this.tipo()}.xls`, aExcel(this.columnas(), this.filas(), this.tipo(), this.metadatos()), 'application/vnd.ms-excel'); }

  metadatos(): { titulo: string; residencia: string; nombreSistema: string; logoUrl: string; generado: string; periodo: string; usuario: string } {
    return {
      titulo: this.tipo(), residencia: this.nombreResidencia(), nombreSistema: this.nombreSistema(),
      logoUrl: this.logoUrl(), generado: new Date().toLocaleString('es-AR'),
      periodo: `${this.desde() || 'inicio'} a ${this.hasta() || 'hoy'}`, usuario: this.auth.usuario()?.nombre || '—',
    };
  }

  async exportarPdf(): Promise<void> {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const ancho = doc.internal.pageSize.getWidth(); const margen = 14; let y = 16;
    const logo = await dataUrl(this.logoUrl());
    if (logo) { try { doc.addImage(logo.url, logo.format, margen, y - 6, 18, 18); } catch { /* logo no bloquea */ } }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(135, 58, 40);
    doc.text(this.nombreResidencia() || this.nombreSistema() || 'Residencia', margen + (logo ? 22 : 0), y); y += 6;
    doc.setFontSize(10); doc.setTextColor(55, 42, 34);
    doc.text(this.nombreSistema(), margen, y); y += 5;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(90, 68, 54);
    doc.text(`Informe: ${this.tipo()}`, margen, y); y += 4;
    doc.text(`Generado: ${new Date().toLocaleString('es-AR')}`, margen, y); y += 4;
    doc.text(`Período: ${this.desde() || 'inicio'} a ${this.hasta() || 'hoy'}`, margen, y); y += 4;
    doc.text(`Usuario: ${this.auth.usuario()?.nombre || '—'}`, margen, y); y += 6;
    doc.setDrawColor(232, 213, 193); doc.line(margen, y, ancho - margen, y); y += 6;

    const cols = this.columnas(); const anchoCol = Math.min(40, (ancho - margen * 2) / cols.length);
    const pintar = (celdas: string[], encabezado = false) => {
      const lineas = Math.max(1, ...celdas.map((t) => doc.splitTextToSize(t, anchoCol - 2).length));
      if (y + lineas * 4 + 3 > 282) { doc.addPage(); y = 16; }
      doc.setFont('helvetica', encabezado ? 'bold' : 'normal'); doc.setFontSize(7);
      doc.setFillColor(247, 229, 211); if (encabezado) doc.rect(margen, y - 3, ancho - margen * 2, lineas * 4 + 3, 'F');
      celdas.forEach((t, i) => doc.text(doc.splitTextToSize(t || '—', anchoCol - 2), margen + i * anchoCol, y));
      y += lineas * 4 + 3; doc.setDrawColor(243, 230, 217); doc.line(margen, y, ancho - margen, y);
    };
    pintar(cols.map((c) => c.titulo), true);
    for (const fila of this.filas()) pintar(cols.map((c) => fila[c.clave] || '—'));
    doc.setFontSize(7); doc.text('Informe generado por el sistema. No sustituye protocolos institucionales ni decisiones profesionales.', margen, 289);
    doc.save(`informe-${this.tipo()}.pdf`);
  }

  monto(valor: number): string { return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(valor)); }

  private calcularFilas(): FilaInforme[] {
    const habitacionNombre = (id: string) => this.habitaciones().find((h) => h.id === id)?.numero ?? '';
    switch (this.tipo()) {
      case 'residentes': return this.residentes().map((r) => ({ residenteId: r.id, apellido: `${r.apellido}, ${r.nombre}`, residente: `${r.apellido}, ${r.nombre}`, dni: r.dni, estado: r.estado, ingreso: r.fechaIngreso, egreso: r.fechaEgreso, habitacion: habitacionNombre(r.habitacionId), categoria: r.estado }));
      case 'ingresos': return this.residentes().filter((r) => r.fechaIngreso).map((r) => ({ residenteId: r.id, fecha: r.fechaIngreso, residente: `${r.apellido}, ${r.nombre}`, dni: r.dni, estado: r.estado, habitacion: habitacionNombre(r.habitacionId), categoria: 'Ingreso' }));
      case 'egresos': return this.residentes().filter((r) => r.fechaEgreso).map((r) => ({ residenteId: r.id, fecha: r.fechaEgreso, residente: `${r.apellido}, ${r.nombre}`, dni: r.dni, estado: r.estado, habitacion: habitacionNombre(r.habitacionId), categoria: 'Egreso' }));
      case 'ocupacion': { const t = new Map<string, number>(); const o = new Map<string, number>(); for (const c of this.camas()) { t.set(c.habitacionId, (t.get(c.habitacionId) ?? 0) + 1); if (c.estado === 'Ocupada') o.set(c.habitacionId, (o.get(c.habitacionId) ?? 0) + 1); } return this.habitaciones().map((h) => { const total = t.get(h.id) ?? 0; const ocup = o.get(h.id) ?? 0; return { numero: h.numero, capacidad: String(h.capacidad), camas: String(total), ocupadas: String(ocup), disponibles: String(Math.max(0, total - ocup)), estado: h.estado, categoria: h.estado }; }); }
      case 'cuidados': case 'evolucion': case 'alimentacion': {
        let lista = this.cuidados();
        if (this.tipo() === 'evolucion') lista = lista.filter((c) => (c.evolucion || '').trim());
        if (this.tipo() === 'alimentacion') lista = lista.filter((c) => c.tipo === 'Alimentación');
        return lista.map((c) => ({ residenteId: c.residenteId, fecha: c.fecha, residente: c.residenteNombre, tipo: c.tipo, categoria: c.tipo, turno: c.turno, observaciones: c.observaciones, evolucion: c.evolucion, empleado: c.autorNombre, estado: c.turno }));
      }
      case 'medicacion': return this.administraciones().map((a) => ({ residenteId: a.residenteId, fecha: a.fechaAdministracion.replace('T', ' '), residente: a.residenteNombre, medicamento: a.medicamento, dosis: a.dosis, horario: a.horarioProgramado, estado: a.confirmado ? 'Confirmado' : '—', empleado: a.administradoPorNombre || a.confirmadoPorNombre, categoria: a.medicamento }));
      case 'controles-pendientes': return this.agenda().filter((a) => a.estadoAlerta !== 'Completada').map((a) => ({ residenteId: a.residenteId, fecha: a.fecha, residente: a.residenteNombre, categoria: a.tipo, titulo: a.titulo, estado: a.estadoAlerta, empleado: a.responsableNombre, tipo: a.tipo }));
      case 'incidentes': return this.incidentes().map((i) => ({ residenteId: i.residenteId, codigo: i.codigo, fecha: `${i.fecha} ${i.hora}`, residente: i.residenteNombre, tipo: i.tipo, categoria: i.tipo, lugar: i.lugar, prioridad: i.prioridad, estado: i.estado, empleado: i.autorNombre }));
      case 'visitas': return this.visitas().map((v) => ({ residenteId: v.residenteId, fecha: v.fecha, residente: v.residenteNombre, familiar: v.familiarNombre, hora: `${v.horaInicio}-${v.horaFin}`, estado: v.estado, empleado: v.familiarNombre, categoria: v.estado }));
      case 'personal': return this.personal().map((p) => ({ apellido: `${p.apellido}, ${p.nombre}`, empleado: `${p.apellido}, ${p.nombre}`, categoria: p.rolInterno, estado: p.estado, email: p.email, telefono: p.telefono, tipo: p.rolInterno }));
      case 'turnos': return this.turnos().map((t) => { const p = this.personal().find((x) => x.id === t.personalId); return { fecha: t.fecha, empleado: p ? `${p.apellido}, ${p.nombre}` : t.personalId, categoria: t.tipo, hora: `${t.horaInicio}-${t.horaFin}`, notas: t.notas, estado: t.tipo, tipo: t.tipo }; });
      case 'actividades': return this.agenda().map((a) => ({ residenteId: a.residenteId, fecha: a.fecha, hora: a.hora, titulo: a.titulo, categoria: a.tipo, residente: a.residenteNombre, empleado: a.responsableNombre, estado: a.estadoAlerta, tipo: a.tipo }));
      case 'documentacion': return this.documentos().map((d) => ({ residenteId: d.sujetoId, titulo: d.titulo, categoria: d.tipoDocumento, tipo: d.tipoDocumento, sujeto: d.sujetoNombre, estado: d.estado, vencimiento: d.fechaVencimiento, nivelAcceso: d.nivelAcceso, empleado: d.modificadoPorNombre || d.cargadoPorNombre, fecha: d.ultimaModificacion }));
      case 'cargos': return this.movimientos().filter((m) => m.tipo === 'Cargo').map((m) => ({ residenteId: m.residenteId, residente: m.residenteNombre, concepto: m.concepto, monto: this.monto(m.monto), estado: m.estado, fecha: m.fecha, empleado: m.creadoPorNombre, categoria: m.estado, tipo: 'Cargo' }));
      case 'pagos': return this.movimientos().filter((m) => m.tipo === 'Pago').map((m) => ({ residenteId: m.residenteId, residente: m.residenteNombre, concepto: m.concepto, monto: this.monto(m.monto), metodo: m.metodoPago, recibo: m.numeroRecibo, fecha: m.fecha, empleado: m.creadoPorNombre, categoria: m.metodoPago, tipo: 'Pago', estado: m.estado }));
      case 'finanzas': return this.movimientos().map((m) => ({ residenteId: m.residenteId, fecha: m.fecha, tipo: m.tipo, residente: m.residenteNombre, concepto: m.concepto, monto: this.monto(m.monto), estado: m.estado, empleado: m.creadoPorNombre, categoria: m.tipo }));
      case 'compras-stock': return [{ aviso: 'No existe módulo de compras ni stock persistido en Firebase. No se muestran datos inventados.' }];
    }
  }
}

function c(clave: string, titulo: string): ColumnaInforme { return { clave, titulo }; }
function unico(valores: string[]): string[] { return [...new Set(valores)].sort(); }
function descargar(nombre: string, contenido: string, tipo: string): void {
  const blob = new Blob([contenido], { type: tipo }); const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a'); enlace.href = url; enlace.download = nombre; enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function dataUrl(url: string): Promise<{ url: string; format: 'PNG' | 'JPEG' } | null> {
  if (!url) return null;
  try { const blob = await (await fetch(url)).blob(); const formato = blob.type.includes('jpeg') || blob.type.includes('jpg') ? 'JPEG' : 'PNG';
    return await new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve({ url: String(reader.result), format: formato }); reader.onerror = () => resolve(null); reader.readAsDataURL(blob); }); } catch { return null; }
}
