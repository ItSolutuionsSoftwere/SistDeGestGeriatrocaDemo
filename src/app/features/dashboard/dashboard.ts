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
import { Cama } from '../habitaciones/habitacion.model';
import { HabitacionesService } from '../habitaciones/habitaciones.service';
import { AdministracionMedicacion, IndicacionMedicacion } from '../medicamentos/medicamento.model';
import { MedicamentosService } from '../medicamentos/medicamentos.service';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';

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
  private readonly branding = inject(BrandingService);

  readonly usuario = this.auth.usuario;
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
  readonly verResidentes = computed(() => this.auth.tienePermiso('residentes.ver'));
  readonly verHabitaciones = computed(() => this.auth.tienePermiso('habitaciones.ver'));
  readonly verAdministracion = computed(() => this.auth.tienePermiso('administracion.ver'));
  readonly verCuidados = computed(() => this.auth.tienePermiso('cuidados.ver'));
  readonly verMedicamentos = computed(() => this.auth.tienePermiso('medicamentos.ver'));
  readonly residentes = signal<Residente[]>([]);
  readonly camas = signal<Cama[]>([]);
  readonly movimientos = signal<MovimientoEconomico[]>([]);
  readonly cuidados = signal<RegistroCuidado[]>([]);
  readonly indicaciones = signal<IndicacionMedicacion[]>([]);
  readonly administraciones = signal<AdministracionMedicacion[]>([]);
  readonly cargando = signal(true);
  readonly error = signal('');

  readonly activos = computed(() => this.residentes().filter((r) => r.estado === 'Activo').length);
  readonly ocupadas = computed(() => this.camas().filter((c) => c.estado === 'Ocupada').length);
  readonly totalCamas = computed(() => this.camas().length);
  readonly porcentajeOcupacion = computed(() =>
    this.totalCamas() ? Math.round((this.ocupadas() / this.totalCamas()) * 100) : 0);
  readonly saldoPendiente = computed(() =>
    this.movimientos()
      .filter((m) => m.tipo === 'Cargo' && m.estado === 'Pendiente')
      .reduce((suma, m) => suma + Number(m.monto), 0));
  readonly cargosPendientes = computed(() =>
    this.movimientos().filter((m) => m.tipo === 'Cargo' && m.estado === 'Pendiente').length);
  readonly cuidadosHoy = computed(() => this.cuidados().filter((c) => c.fecha === this.hoy()).length);
  readonly indicacionesActivas = computed(() => this.indicaciones().filter((i) => i.activa).length);
  readonly administracionesHoy = computed(() =>
    this.administraciones().filter((a) => a.fechaAdministracion.startsWith(this.hoy())).length);

  readonly ultimosCuidados = computed(() => this.cuidados().slice(0, 4));
  readonly ultimosMovimientos = computed(() => this.movimientos().slice(0, 4));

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

      if (this.auth.tienePermiso('residentes.ver')) {
        tareas.push(this.residentesService.listar().then((v) => this.residentes.set(v)));
      }
      if (this.auth.tienePermiso('habitaciones.ver')) {
        tareas.push(this.habitacionesService.listarTodasLasCamas().then((v) => this.camas.set(v)));
      }
      if (this.auth.tienePermiso('administracion.ver')) {
        tareas.push(this.administracionService.listar().then((v) => this.movimientos.set(v)));
      }
      if (this.auth.tienePermiso('cuidados.ver')) {
        tareas.push(this.cuidadosService.listar().then((v) => this.cuidados.set(v)));
      }
      if (this.auth.tienePermiso('medicamentos.ver')) {
        tareas.push(
          this.medicamentosService.listarIndicaciones().then((v) => this.indicaciones.set(v)),
          this.medicamentosService.listarAdministraciones().then((v) => this.administraciones.set(v)),
        );
      }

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

  private hoy(): string {
    return new Date().toISOString().slice(0, 10);
  }
}
