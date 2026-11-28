import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { AdministracionService } from './administracion.service';
import {
  DatosCargo,
  DatosPago,
  METODOS_PAGO,
  MovimientoEconomico,
  EstadoCargo,
  validarCargo,
  validarPago,
} from './movimiento.model';

@Component({
  selector: 'app-administracion',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmDialog, SearchField, StateView],
  templateUrl: './administracion.html',
  styleUrl: './administracion.css',
})
export class Administracion implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AdministracionService);
  private readonly residentesService = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly metodosPago = METODOS_PAGO;
  readonly movimientos = signal<MovimientoEconomico[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly vista = signal<'cargos' | 'pagos'>('cargos');
  readonly texto = signal('');
  readonly residenteFiltro = signal('');
  readonly estadoFiltro = signal<EstadoCargo | 'Aplicado' | ''>('');
  readonly cargoFormAbierto = signal(false);
  readonly pagoFormAbierto = signal(false);
  readonly residentePago = signal('');
  readonly confirmandoAnulacion = signal<MovimientoEconomico | null>(null);
  readonly recibo = signal<MovimientoEconomico | null>(null);
  readonly puedeEditar = computed(() => this.auth.tienePermiso('administracion.editar'));

  readonly cargos = computed(() => this.movimientos().filter((m) => m.tipo === 'Cargo'));
  readonly pagos = computed(() => this.movimientos().filter((m) => m.tipo === 'Pago'));
  readonly cargosPendientes = computed(() => this.cargos().filter((c) => c.estado === 'Pendiente'));
  readonly totalCargos = computed(() =>
    this.cargos().filter((c) => c.estado !== 'Anulado').reduce((suma, c) => suma + Number(c.monto), 0));
  readonly totalPagado = computed(() =>
    this.pagos().reduce((suma, p) => suma + Number(p.monto), 0));
  readonly saldoPendiente = computed(() =>
    this.cargosPendientes().reduce((suma, c) => suma + Number(c.monto), 0));

  readonly cargosDelResidentePago = computed(() =>
    this.cargosPendientes().filter((c) => c.residenteId === this.residentePago()));

  readonly filtrados = computed(() => {
    const items = this.vista() === 'cargos' ? this.cargos() : this.pagos();
    const texto = this.texto().trim().toLowerCase();
    const residenteId = this.residenteFiltro();
    const estado = this.estadoFiltro();
    return items.filter((m) => {
      const coincideTexto = !texto ||
        `${m.residenteNombre} ${m.concepto} ${m.numeroRecibo} ${m.comprobante}`.toLowerCase().includes(texto);
      return coincideTexto && (!residenteId || m.residenteId === residenteId) &&
        (!estado || m.estado === estado || (this.vista() === 'pagos' && estado === 'Aplicado' && m.tipo === 'Pago'));
    });
  });

  cargoForm!: FormGroup;
  pagoForm!: FormGroup;

  ngOnInit(): void {
    this.cargoForm = this.fb.group({
      residenteId: ['', Validators.required],
      concepto: ['', Validators.required],
      monto: [0, [Validators.required, Validators.min(0.01)]],
      fecha: [new Date().toISOString().slice(0, 10), Validators.required],
      observaciones: [''],
    });
    this.pagoForm = this.fb.group({
      residenteId: ['', Validators.required],
      cargoId: ['', Validators.required],
      monto: [0, [Validators.required, Validators.min(0.01)]],
      fecha: [new Date().toISOString().slice(0, 10), Validators.required],
      metodoPago: ['Efectivo', Validators.required],
      comprobante: [''],
      observaciones: [''],
    });
    void this.cargar();
  }

  get fc() { return this.cargoForm.controls; }
  get fp() { return this.pagoForm.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [movimientos, residentes] = await Promise.all([
        this.service.listar(),
        this.residentesService.listar(),
      ]);
      this.movimientos.set(movimientos);
      this.residentes.set(residentes);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirCargo(): void {
    this.cargoForm.reset({ fecha: new Date().toISOString().slice(0, 10), monto: 0 });
    this.cargoFormAbierto.set(true);
  }

  abrirPago(): void {
    this.pagoForm.reset({ fecha: new Date().toISOString().slice(0, 10), metodoPago: 'Efectivo', monto: 0 });
    this.residentePago.set('');
    this.pagoFormAbierto.set(true);
  }

  cambiarResidentePago(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.residentePago.set(id);
    this.pagoForm.patchValue({ cargoId: '', monto: 0 });
  }

  seleccionarCargo(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const cargo = this.cargosPendientes().find((c) => c.id === id);
    this.pagoForm.patchValue({ cargoId: id, monto: cargo ? Number(cargo.monto) : 0 });
  }

  async guardarCargo(): Promise<void> {
    this.error.set('');
    if (this.cargoForm.invalid) {
      this.cargoForm.markAllAsTouched();
      return;
    }
    const datos: DatosCargo = this.cargoForm.value;
    const errorValidacion = validarCargo(datos);
    if (errorValidacion) { this.error.set(errorValidacion); return; }

    const residente = this.residentes().find((r) => r.id === datos.residenteId);
    if (!residente) { this.error.set('El residente seleccionado no está disponible.'); return; }

    this.guardando.set(true);
    try {
      await this.service.crearCargo(datos, `${residente.apellido}, ${residente.nombre}`);
      this.cargoFormAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async guardarPago(): Promise<void> {
    this.error.set('');
    if (this.pagoForm.invalid) {
      this.pagoForm.markAllAsTouched();
      return;
    }
    const datos: DatosPago = this.pagoForm.value;
    const errorValidacion = validarPago(datos);
    if (errorValidacion) { this.error.set(errorValidacion); return; }

    const residente = this.residentes().find((r) => r.id === datos.residenteId);
    if (!residente) { this.error.set('El residente seleccionado no está disponible.'); return; }

    this.guardando.set(true);
    try {
      await this.service.registrarPago(datos, `${residente.apellido}, ${residente.nombre}`);
      this.pagoFormAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirAnulacion(cargo: MovimientoEconomico): void {
    this.confirmandoAnulacion.set(cargo);
  }

  async confirmarAnulacion(): Promise<void> {
    const cargo = this.confirmandoAnulacion();
    if (!cargo) return;
    this.confirmandoAnulacion.set(null);
    this.error.set('');
    try {
      await this.service.anularCargo(cargo.id);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  verRecibo(pago: MovimientoEconomico): void {
    this.recibo.set(pago);
  }

  imprimirRecibo(): void {
    window.print();
  }

  monto(valor: number): string {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(Number(valor));
  }
}
