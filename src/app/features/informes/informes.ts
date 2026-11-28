import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { StateView } from '../../shared/components/state-view/state-view';
import { AdministracionService } from '../administracion/administracion.service';
import { MovimientoEconomico } from '../administracion/movimiento.model';
import { CuidadosService } from '../cuidados/cuidados.service';
import { RegistroCuidado } from '../cuidados/cuidado.model';
import { Habitacion } from '../habitaciones/habitacion.model';
import { HabitacionesService } from '../habitaciones/habitaciones.service';
import { AdministracionMedicacion } from '../medicamentos/medicamento.model';
import { MedicamentosService } from '../medicamentos/medicamentos.service';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { aCsv, ColumnaInforme, FilaInforme, TipoInforme } from './informe.model';

interface OpcionInforme {
  valor: TipoInforme;
  etiqueta: string;
}

@Component({
  selector: 'app-informes',
  standalone: true,
  imports: [StateView],
  templateUrl: './informes.html',
  styleUrl: './informes.css',
})
export class Informes implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly residentesService = inject(ResidentesService);
  private readonly habitacionesService = inject(HabitacionesService);
  private readonly administracionService = inject(AdministracionService);
  private readonly cuidadosService = inject(CuidadosService);
  private readonly medicamentosService = inject(MedicamentosService);

  private readonly verResidentes = this.auth.tienePermiso('residentes.ver');
  private readonly verHabitaciones = this.auth.tienePermiso('habitaciones.ver');
  private readonly verAdministracion = this.auth.tienePermiso('administracion.ver');
  private readonly verCuidados = this.auth.tienePermiso('cuidados.ver');
  private readonly verMedicamentos = this.auth.tienePermiso('medicamentos.ver');

  readonly tipo = signal<TipoInforme>('residentes');
  readonly cargando = signal(true);
  readonly error = signal('');
  readonly residentes = signal<Residente[]>([]);
  readonly habitaciones = signal<Habitacion[]>([]);
  readonly camasOcupadasPorHabitacion = signal<Record<string, number>>({});
  readonly movimientos = signal<MovimientoEconomico[]>([]);
  readonly cuidados = signal<RegistroCuidado[]>([]);
  readonly administraciones = signal<AdministracionMedicacion[]>([]);

  readonly opciones = computed<OpcionInforme[]>(() => {
    const lista: OpcionInforme[] = [];
    if (this.verResidentes) lista.push({ valor: 'residentes', etiqueta: 'Residentes' });
    if (this.verHabitaciones) lista.push({ valor: 'ocupacion', etiqueta: 'Ocupación por habitación' });
    if (this.verAdministracion) {
      lista.push({ valor: 'cargos', etiqueta: 'Cargos' }, { valor: 'pagos', etiqueta: 'Pagos' });
    }
    if (this.verCuidados) lista.push({ valor: 'cuidados', etiqueta: 'Cuidados' });
    if (this.verMedicamentos) lista.push({ valor: 'administraciones', etiqueta: 'Administraciones' });
    return lista;
  });

  readonly columnas = computed<ColumnaInforme[]>(() => {
    switch (this.tipo()) {
      case 'residentes': return [
        { clave: 'apellido', titulo: 'Apellido y nombre' }, { clave: 'dni', titulo: 'DNI' },
        { clave: 'estado', titulo: 'Estado' }, { clave: 'ingreso', titulo: 'Ingreso' },
        { clave: 'egreso', titulo: 'Egreso' }, { clave: 'habitacion', titulo: 'Habitación' },
      ];
      case 'ocupacion': return [
        { clave: 'numero', titulo: 'Habitación' }, { clave: 'capacidad', titulo: 'Capacidad' },
        { clave: 'camas', titulo: 'Camas' }, { clave: 'ocupadas', titulo: 'Ocupadas' },
        { clave: 'estado', titulo: 'Estado' },
      ];
      case 'cargos': return [
        { clave: 'residente', titulo: 'Residente' }, { clave: 'concepto', titulo: 'Concepto' },
        { clave: 'monto', titulo: 'Monto' }, { clave: 'estado', titulo: 'Estado' },
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'autor', titulo: 'Registrado por' },
      ];
      case 'pagos': return [
        { clave: 'residente', titulo: 'Residente' }, { clave: 'concepto', titulo: 'Concepto' },
        { clave: 'monto', titulo: 'Monto' }, { clave: 'metodo', titulo: 'Método' },
        { clave: 'recibo', titulo: 'Recibo' }, { clave: 'fecha', titulo: 'Fecha' },
        { clave: 'autor', titulo: 'Confirmado por' },
      ];
      case 'cuidados': return [
        { clave: 'fecha', titulo: 'Fecha' }, { clave: 'residente', titulo: 'Residente' },
        { clave: 'tipo', titulo: 'Tipo' }, { clave: 'turno', titulo: 'Turno' },
        { clave: 'observaciones', titulo: 'Observaciones' }, { clave: 'autor', titulo: 'Registrado por' },
      ];
      case 'administraciones': return [
        { clave: 'fecha', titulo: 'Fecha y hora' }, { clave: 'residente', titulo: 'Residente' },
        { clave: 'medicamento', titulo: 'Medicamento' }, { clave: 'dosis', titulo: 'Dosis' },
        { clave: 'horario', titulo: 'Horario prog.' }, { clave: 'autor', titulo: 'Confirmado por' },
      ];
    }
  });

  readonly filas = computed<FilaInforme[]>(() => {
    switch (this.tipo()) {
      case 'residentes':
        return this.residentes().map((r) => ({
          apellido: `${r.apellido}, ${r.nombre}`, dni: r.dni, estado: r.estado,
          ingreso: r.fechaIngreso, egreso: r.fechaEgreso, habitacion: r.habitacionId,
        }));
      case 'ocupacion': {
        const ocupadas = this.camasOcupadasPorHabitacion();
        return this.habitaciones().map((h) => ({
          numero: h.numero, capacidad: String(h.capacidad),
          camas: String(this.camasTotalesPorHabitacion()[h.id] ?? 0),
          ocupadas: String(ocupadas[h.id] ?? 0), estado: h.estado,
        }));
      }
      case 'cargos':
        return this.movimientos().filter((m) => m.tipo === 'Cargo').map((m) => ({
          residente: m.residenteNombre, concepto: m.concepto, monto: this.monto(m.monto),
          estado: m.estado, fecha: m.fecha, autor: m.creadoPorNombre,
        }));
      case 'pagos':
        return this.movimientos().filter((m) => m.tipo === 'Pago').map((m) => ({
          residente: m.residenteNombre, concepto: m.concepto, monto: this.monto(m.monto),
          metodo: m.metodoPago, recibo: m.numeroRecibo, fecha: m.fecha, autor: m.creadoPorNombre,
        }));
      case 'cuidados':
        return this.cuidados().map((c) => ({
          fecha: c.fecha, residente: c.residenteNombre, tipo: c.tipo, turno: c.turno,
          observaciones: c.observaciones, autor: c.autorNombre,
        }));
      case 'administraciones':
        return this.administraciones().map((a) => ({
          fecha: a.fechaAdministracion.replace('T', ' '), residente: a.residenteNombre,
          medicamento: a.medicamento, dosis: a.dosis, horario: a.horarioProgramado,
          autor: a.confirmadoPorNombre,
        }));
    }
  });

  private readonly camasTotalesPorHabitacion = signal<Record<string, number>>({});

  ngOnInit(): void {
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const tareas: Promise<unknown>[] = [];
      if (this.verResidentes) {
        tareas.push(this.residentesService.listar().then((v) => this.residentes.set(v)));
      }
      if (this.verHabitaciones) {
        tareas.push(
          this.habitacionesService.listar().then((v) => this.habitaciones.set(v)),
          this.habitacionesService.listarTodasLasCamas().then((camas) => {
            const totales: Record<string, number> = {};
            const ocupadas: Record<string, number> = {};
            for (const cama of camas) {
              totales[cama.habitacionId] = (totales[cama.habitacionId] ?? 0) + 1;
              if (cama.estado === 'Ocupada') {
                ocupadas[cama.habitacionId] = (ocupadas[cama.habitacionId] ?? 0) + 1;
              }
            }
            this.camasTotalesPorHabitacion.set(totales);
            this.camasOcupadasPorHabitacion.set(ocupadas);
          }),
        );
      }
      if (this.verAdministracion) {
        tareas.push(this.administracionService.listar().then((v) => this.movimientos.set(v)));
      }
      if (this.verCuidados) {
        tareas.push(this.cuidadosService.listar().then((v) => this.cuidados.set(v)));
      }
      if (this.verMedicamentos) {
        tareas.push(this.medicamentosService.listarAdministraciones().then((v) => this.administraciones.set(v)));
      }

      await Promise.all(tareas);
      if (!this.opciones().some((o) => o.valor === this.tipo())) {
        this.tipo.set(this.opciones()[0]?.valor ?? 'residentes');
      }
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  exportarCsv(): void {
    const contenido = aCsv(this.columnas(), this.filas());
    const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `informe-${this.tipo()}.csv`;
    enlace.click();
    URL.revokeObjectURL(url);
  }

  private monto(valor: number): string {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(valor));
  }
}
