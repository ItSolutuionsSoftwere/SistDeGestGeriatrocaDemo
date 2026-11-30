import { Component, OnDestroy, OnInit, inject, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { BrandingService } from '../../core/services/branding.service';
import { FECHA_VERSION_SISTEMA, VERSION_SISTEMA } from '../../core/version';
import { saludoPorHora } from './saludo';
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
import { Documento, estadoVencimiento } from '../documental/documento.model';
import { DocumentalService } from '../documental/documental.service';
import { SolicitudVisita } from '../portal-familiares/portal-familiar.model';
import { PortalFamiliaresService } from '../portal-familiares/portal-familiares.service';

type Periodo = 'hoy' | 'semana' | 'mes' | 'todo';
interface GraficoItem { label: string; value: number; }

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly residentesService = inject(ResidentesService);
  private readonly habitacionesService = inject(HabitacionesService);
  private readonly administracionService = inject(AdministracionService);
  private readonly cuidadosService = inject(CuidadosService);
  private readonly medicamentosService = inject(MedicamentosService);
  private readonly personalService = inject(PersonalService);
  private readonly incidentesService = inject(IncidentesService);
  private readonly agendaService = inject(AgendaService);
  private readonly documentalService = inject(DocumentalService);
  private readonly portalFamiliaresService = inject(PortalFamiliaresService);
  private readonly branding = inject(BrandingService);

  readonly usuario = this.auth.usuario;
  readonly rol = computed(() => this.auth.usuario()?.rol ?? '');
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly nombreEmpresa = computed(() => {
    const datos = this.branding.datos();
    return datos.razonSocial.trim() || datos.nombre;
  });
  readonly nombreSistema = computed(() => this.branding.datos().nombreSistema);
  readonly versionSistema = VERSION_SISTEMA;
  readonly fechaVersionSistema = FECHA_VERSION_SISTEMA;
  readonly ahora = signal(new Date());
  private reloj?: ReturnType<typeof setInterval>;
  readonly hora = computed(() =>
    this.ahora().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  readonly fecha = computed(() =>
    this.ahora().toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  readonly saludo = computed(() => saludoPorHora(this.ahora().getHours(), {
    manana: this.branding.datos().saludoManana,
    tarde: this.branding.datos().saludoTarde,
    noche: this.branding.datos().saludoNoche,
  }));
  readonly saludoCompleto = computed(() => {
    const empresa = this.nombreEmpresa().trim();
    const final = /[.!?]$/.test(empresa) ? '' : '.';
    return `${this.saludo()}, ${empresa}${final}`;
  });

  readonly periodo = signal<Periodo>('hoy');
  readonly sectorFiltro = signal('');
  readonly verResidentes = computed(() => this.auth.tienePermiso('residentes.ver'));
  readonly verHabitaciones = computed(() => this.auth.tienePermiso('habitaciones.ver'));
  readonly verAdministracion = computed(() => this.auth.tienePermiso('administracion.ver'));
  readonly verCuidados = computed(() => this.auth.tienePermiso('cuidados.ver'));
  readonly verMedicamentos = computed(() => this.auth.tienePermiso('medicamentos.ver'));
  readonly verPersonal = computed(() => this.auth.tienePermiso('personal.ver'));
  readonly verIncidentes = computed(() => this.auth.tienePermiso('incidentes.ver'));
  readonly verAgenda = computed(() => this.auth.tienePermiso('agenda.ver'));
  readonly verDocumentos = computed(() => this.auth.tienePermiso('documentos.ver'));
  readonly verPortalAdmin = computed(() => this.auth.tienePermiso('portal-familiares.admin'));
  readonly esAdministrador = computed(() => this.rol() === 'Administrador');
  readonly esProfesional = computed(() => this.rol() === 'Profesional');
  readonly esCuidador = computed(() => this.rol() === 'Cuidador');
  readonly esAdministrativo = computed(() => this.rol() === 'Administrativo');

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
  readonly cargando = signal(true);
  readonly error = signal('');

  readonly sectores = computed(() => this.habitaciones().map((h) => ({ id: h.id, nombre: h.numero })));
  readonly camasFiltradas = computed(() => this.sectorFiltro()
    ? this.camas().filter((c) => c.habitacionId === this.sectorFiltro()) : this.camas());
  readonly residentesFiltrados = computed(() => this.sectorFiltro()
    ? this.residentes().filter((r) => r.habitacionId === this.sectorFiltro()) : this.residentes());
  readonly activos = computed(() => this.residentesFiltrados().filter((r) => r.estado === 'Activo').length);
  readonly ocupadas = computed(() => this.camasFiltradas().filter((c) => c.estado === 'Ocupada').length);
  readonly totalCamas = computed(() => this.camasFiltradas().length);
  readonly camasDisponibles = computed(() => this.camasFiltradas().filter((c) => c.estado === 'Libre').length);
  readonly porcentajeOcupacion = computed(() =>
    this.totalCamas() ? Math.round((this.ocupadas() / this.totalCamas()) * 100) : 0);
  readonly ingresosRecientes = computed(() =>
    this.residentesFiltrados().filter((r) => this.enPeriodo(r.fechaIngreso)).length);
  readonly egresosRecientes = computed(() =>
    this.residentesFiltrados().filter((r) => r.fechaEgreso && this.enPeriodo(r.fechaEgreso)).length);

  readonly saldoPendiente = computed(() =>
    this.movimientos().filter((m) => m.tipo === 'Cargo' && m.estado === 'Pendiente')
      .reduce((suma, m) => suma + Number(m.monto), 0));
  readonly cargosPendientes = computed(() =>
    this.movimientos().filter((m) => m.tipo === 'Cargo' && m.estado === 'Pendiente').length);
  readonly movimientosPeriodo = computed(() => this.movimientos().filter((m) => this.enPeriodo(m.fecha)));
  readonly ingresosEconomicos = computed(() =>
    this.movimientosPeriodo().filter((m) => m.tipo === 'Pago' && m.estado === 'Aplicado')
      .reduce((s, m) => s + Number(m.monto), 0));
  readonly egresosEconomicos = computed(() =>
    this.movimientosPeriodo().filter((m) => m.tipo === 'Cargo' && m.estado !== 'Anulado')
      .reduce((s, m) => s + Number(m.monto), 0));

  readonly cuidadosHoy = computed(() => this.cuidados().filter((c) => c.fecha === this.hoy()).length);
  readonly cuidadosPeriodo = computed(() => this.cuidados().filter((c) => this.enPeriodo(c.fecha)));
  readonly indicacionesActivas = computed(() => this.indicaciones().filter((i) => i.activa).length);
  readonly administracionesHoy = computed(() =>
    this.administraciones().filter((a) => a.fechaAdministracion.startsWith(this.hoy())).length);
  readonly medicacionPendienteHoy = computed(() => this.calcularMedicacionPendiente());
  readonly ultimosCuidados = computed(() => this.cuidadosPeriodo().slice(0, 4));
  readonly ultimosMovimientos = computed(() => this.movimientosPeriodo().slice(0, 4));

  readonly personalActivo = computed(() => this.personal().filter((p) => p.estado === 'Activo').length);
  readonly turnoActualTexto = computed(() => {
    const hora = this.hora().slice(0, 5);
    return this.turnos().filter((t) => t.fecha === this.hoy() && t.horaInicio <= hora && hora <= t.horaFin);
  });
  readonly turnosActuales = computed(() => this.turnoActualTexto().length);

  readonly incidentesAbiertos = computed(() =>
    this.incidentes().filter((i) => i.estado !== 'Cerrado' && this.enPeriodo(i.fecha)).length);
  readonly controlesPendientes = computed(() =>
    this.agenda().filter((a) => a.tipo === 'Control periódico' && a.estadoAlerta !== 'Completada').length);
  readonly consultasProximas = computed(() =>
    this.agenda().filter((a) =>
      a.tipo === 'Consulta médica' && a.estadoAlerta !== 'Completada' && a.fecha >= this.hoy()).length);
  readonly documentosVencidos = computed(() =>
    this.documentos().filter((d) => estadoVencimiento(d) === 'Vencido').length);
  readonly visitasProgramadas = computed(() =>
    this.visitas().filter((v) => v.fecha >= this.hoy() && v.estado !== 'Cancelada' && v.estado !== 'Rechazada' && v.estado !== 'Completada').length);

  readonly graficoOcupacion = computed<GraficoItem[]>(() => [
    { label: 'Ocupadas', value: this.ocupadas() },
    { label: 'Disponibles', value: this.camasDisponibles() },
    { label: 'Mantenimiento', value: this.camasFiltradas().filter((c) => c.estado === 'Mantenimiento').length },
  ]);
  readonly graficoPersonal = computed<GraficoItem[]>(() => this.agrupar(this.personal().filter((p) => p.estado === 'Activo'), (p) => p.rolInterno));
  readonly graficoTurnos = computed<GraficoItem[]>(() => ['Mañana', 'Tarde', 'Noche'].map((tipo) => ({
    label: tipo, value: this.turnos().filter((t) => t.fecha === this.hoy() && t.tipo === tipo).length,
  })));
  readonly graficoIncidencias = computed<GraficoItem[]>(() => this.agrupar(this.incidentes(), (i) => i.estado));

  ngOnInit(): void {
    void this.cargar();
    this.reloj = setInterval(() => this.ahora.set(new Date()), 1000);
  }

  ngOnDestroy(): void {
    if (this.reloj) clearInterval(this.reloj);
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const tareas: Promise<unknown>[] = [];
      if (this.auth.tienePermiso('residentes.ver')) tareas.push(this.residentesService.listar().then((v) => this.residentes.set(v)));
      if (this.auth.tienePermiso('habitaciones.ver')) {
        tareas.push(this.habitacionesService.listar().then((v) => this.habitaciones.set(v)));
        tareas.push(this.habitacionesService.listarTodasLasCamas().then((v) => this.camas.set(v)));
      }
      if (this.auth.tienePermiso('administracion.ver')) tareas.push(this.administracionService.listar().then((v) => this.movimientos.set(v)));
      if (this.auth.tienePermiso('cuidados.ver')) tareas.push(this.cuidadosService.listar().then((v) => this.cuidados.set(v)));
      if (this.auth.tienePermiso('medicamentos.ver')) {
        tareas.push(this.medicamentosService.listarIndicaciones().then((v) => this.indicaciones.set(v)));
        tareas.push(this.medicamentosService.listarAdministraciones().then((v) => this.administraciones.set(v)));
      }
      if (this.auth.tienePermiso('personal.ver')) {
        tareas.push(this.personalService.listar().then((v) => this.personal.set(v)));
        tareas.push(this.personalService.listarTodosLosTurnos().then((v) => this.turnos.set(v)));
      }
      if (this.auth.tienePermiso('incidentes.ver')) tareas.push(this.incidentesService.listar().then((v) => this.incidentes.set(v)));
      if (this.auth.tienePermiso('agenda.ver')) tareas.push(this.agendaService.listar().then((v) => this.agenda.set(v)));
      if (this.auth.tienePermiso('documentos.ver')) tareas.push(this.documentalService.listar().then((v) => this.documentos.set(v)));
      if (this.auth.tienePermiso('portal-familiares.admin')) tareas.push(this.portalFamiliaresService.listarVisitasAdmin().then((v) => this.visitas.set(v)));
      await Promise.all(tareas);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  monto(valor: number): string {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(valor));
  }

  maximo(items: GraficoItem[]): number {
    return Math.max(1, ...items.map((i) => i.value));
  }

  private agrupar<T>(items: T[], clave: (item: T) => string): GraficoItem[] {
    const mapa = new Map<string, number>();
    for (const item of items) mapa.set(clave(item), (mapa.get(clave(item)) ?? 0) + 1);
    return [...mapa.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  }

  private hoy(): string {
    const d = new Date();
    const dos = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  }

  private enPeriodo(fecha: string): boolean {
    const d = (fecha || '').slice(0, 10);
    if (!d) return false;
    if (this.periodo() === 'todo') return true;
    const hoy = this.hoy();
    if (this.periodo() === 'hoy') return d === hoy;
    if (this.periodo() === 'mes') return d.slice(0, 7) === hoy.slice(0, 7);
    const base = new Date(`${hoy}T00:00:00`);
    const dia = base.getDay();
    base.setDate(base.getDate() - (dia === 0 ? 6 : dia - 1));
    const dos = (n: number) => String(n).padStart(2, '0');
    const inicio = `${base.getFullYear()}-${dos(base.getMonth() + 1)}-${dos(base.getDate())}`;
    return d >= inicio && d <= hoy;
  }

  private calcularMedicacionPendiente(): number {
    const hoy = this.hoy();
    const administraciones = this.administraciones().filter((a) => a.fechaAdministracion.startsWith(hoy));
    let pendientes = 0;
    for (const ind of this.indicaciones()) {
      if (!ind.activa) continue;
      if (ind.fechaInicio > hoy) continue;
      if (ind.fechaFin && ind.fechaFin < hoy) continue;
      for (const horario of ind.horarios) {
        const hecha = administraciones.some((a) => a.indicacionId === ind.id && a.horarioProgramado === horario);
        if (!hecha) pendientes++;
      }
    }
    return pendientes;
  }
}
