import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { Personal } from '../personal/personal.model';
import { PersonalService } from '../personal/personal.service';
import {
  Actividad,
  DatosActividad,
  ESTADOS_ALERTA,
  EstadoAlerta,
  TIPOS_ACTIVIDAD,
  enMes,
  enSemana,
  estadoVisible,
  hoyLocal,
  validarActividad,
} from './actividad.model';
import { AgendaService } from './agenda.service';

type Vista = 'dia' | 'semana' | 'mes';

const ORDEN_ALERTAS: Record<EstadoAlerta, number> = {
  Urgente: 0, Vencida: 1, 'Próxima a vencer': 2, Pendiente: 3, Completada: 4,
};

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [ReactiveFormsModule, SearchField, StateView],
  templateUrl: './agenda.html',
  styleUrl: './agenda.css',
})
export class Agenda implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AgendaService);
  private readonly residentesService = inject(ResidentesService);
  private readonly personalService = inject(PersonalService);
  private readonly auth = inject(AuthService);

  readonly tipos = TIPOS_ACTIVIDAD;
  readonly estadosAlerta = ESTADOS_ALERTA;
  readonly hoy = hoyLocal;

  readonly actividades = signal<Actividad[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly tab = signal<'agenda' | 'alertas'>('agenda');
  readonly vista = signal<Vista>('semana');
  readonly referencia = signal(hoyLocal());
  readonly texto = signal('');
  readonly tipoFiltro = signal('');
  readonly estadoFiltro = signal('');
  readonly responsableFiltro = signal('');
  readonly formularioAbierto = signal(false);
  readonly seleccionadoId = signal('');
  readonly finalizacionAbierta = signal(false);
  readonly escalamientoAbierto = signal(false);

  readonly puedeEditar = computed(() => this.auth.tienePermiso('agenda.editar'));

  readonly filtradas = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    return this.actividades().filter((a) => {
      const coincide = !texto ||
        `${a.titulo} ${a.descripcion} ${a.residenteNombre} ${a.responsableNombre}`.toLowerCase().includes(texto);
      return coincide &&
        (!this.tipoFiltro() || a.tipo === this.tipoFiltro()) &&
        (!this.estadoFiltro() || this.estado(a) === this.estadoFiltro()) &&
        (!this.responsableFiltro() || a.responsableUid === this.responsableFiltro());
    });
  });

  readonly enVista = computed(() => {
    const ref = this.referencia();
    if (this.vista() === 'dia') return this.filtradas().filter((a) => a.fecha === ref);
    if (this.vista() === 'semana') return this.filtradas().filter((a) => enSemana(a.fecha, ref));
    return this.filtradas().filter((a) => enMes(a.fecha, ref));
  });

  readonly alertas = computed(() => this.actividades()
    .filter((a) => this.estado(a) !== 'Completada')
    .sort((a, b) =>
      ORDEN_ALERTAS[this.estado(a)] - ORDEN_ALERTAS[this.estado(b)] ||
      `${a.fecha} ${a.hora}`.localeCompare(`${b.fecha} ${b.hora}`)));

  readonly diasSemana = computed(() => {
    const base = new Date(`${this.referencia()}T00:00:00`);
    const dia = base.getDay();
    base.setDate(base.getDate() - (dia === 0 ? 6 : dia - 1));
    const dos = (n: number) => String(n).padStart(2, '0');
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
    });
  });

  readonly diasMes = computed(() => {
    const [anio, mes] = this.referencia().split('-').map(Number);
    const primero = new Date(anio, mes - 1, 1);
    const offset = primero.getDay() === 0 ? 6 : primero.getDay() - 1;
    const total = new Date(anio, mes, 0).getDate();
    const dias: string[] = Array(offset).fill('');
    for (let d = 1; d <= total; d++) {
      dias.push(`${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return dias;
  });

  readonly seleccionado = computed(() =>
    this.actividades().find((a) => a.id === this.seleccionadoId()) ?? null);

  form!: FormGroup;
  formFinalizacion!: FormGroup;
  formEscalado!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      titulo: ['', Validators.required],
      tipo: ['Consulta médica', Validators.required],
      fecha: [hoyLocal(), Validators.required],
      hora: ['09:00', Validators.required],
      descripcion: [''],
      residenteId: [''],
      responsableUid: [''],
      diasAnticipacion: [3, Validators.required],
      estadoAlerta: ['Pendiente', Validators.required],
    });
    this.formFinalizacion = this.fb.group({
      observaciones: ['', Validators.required],
    });
    this.formEscalado = this.fb.group({
      motivo: ['', Validators.required],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  estado(actividad: Actividad): EstadoAlerta {
    return estadoVisible(actividad);
  }

  actividadesEn(dia: string): Actividad[] {
    if (!dia) return [];
    return this.enVista().filter((a) => a.fecha === dia);
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [actividades, residentes, personal] = await Promise.all([
        this.service.listar(),
        this.residentesService.listar(),
        this.personalService.listar(),
      ]);
      this.actividades.set(actividades);
      this.residentes.set(residentes);
      this.personal.set(personal);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  mover(direccion: number): void {
    const base = new Date(`${this.referencia()}T00:00:00`);
    if (this.vista() === 'dia') base.setDate(base.getDate() + direccion);
    else if (this.vista() === 'semana') base.setDate(base.getDate() + direccion * 7);
    else base.setMonth(base.getMonth() + direccion);
    const dos = (n: number) => String(n).padStart(2, '0');
    this.referencia.set(`${base.getFullYear()}-${dos(base.getMonth() + 1)}-${dos(base.getDate())}`);
  }

  abrirNuevo(): void {
    this.form.reset({
      titulo: '', tipo: 'Consulta médica', fecha: this.referencia(), hora: '09:00',
      descripcion: '', residenteId: '', responsableUid: '', diasAnticipacion: 3,
      estadoAlerta: 'Pendiente',
    });
    this.error.set('');
    this.formularioAbierto.set(true);
  }

  private nombreDe<T extends { id: string; apellido: string; nombre: string }>(
    lista: T[], id: string,
  ): string {
    const item = lista.find((x) => x.id === id);
    return item ? `${item.apellido}, ${item.nombre}` : '';
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const datos: DatosActividad = {
      titulo: String(v['titulo']).trim(),
      tipo: v['tipo'],
      fecha: v['fecha'],
      hora: v['hora'],
      descripcion: String(v['descripcion'] ?? '').trim(),
      residenteId: v['residenteId'] || '',
      residenteNombre: this.nombreDe(this.residentes(), v['residenteId'] || ''),
      responsableUid: v['responsableUid'] || '',
      responsableNombre: this.nombreDe(this.personal(), v['responsableUid'] || ''),
      diasAnticipacion: Number(v['diasAnticipacion']),
      estadoAlerta: v['estadoAlerta'],
    };
    const problema = validarActividad(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }
    this.guardando.set(true);
    try {
      await this.service.crear(datos, this.service.nuevoId());
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  verDetalle(actividad: Actividad): void {
    this.formularioAbierto.set(false);
    this.seleccionadoId.set(actividad.id);
    this.finalizacionAbierta.set(false);
    this.escalamientoAbierto.set(false);
    this.error.set('');
  }

  private async accion(operacion: () => Promise<void>): Promise<void> {
    this.guardando.set(true);
    this.error.set('');
    try {
      await operacion();
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  finalizar(): void {
    const actividad = this.seleccionado();
    if (!actividad || this.formFinalizacion.invalid) {
      this.formFinalizacion.markAllAsTouched();
      return;
    }
    const observaciones = String(this.ff['observaciones'].value ?? '');
    void this.accion(() => this.service.completar(actividad.id, observaciones))
      .then(() => this.finalizacionAbierta.set(false));
  }

  reactivar(): void {
    const actividad = this.seleccionado();
    if (actividad) void this.accion(() => this.service.reactivar(actividad.id));
  }

  marcarUrgente(): void {
    const actividad = this.seleccionado();
    if (actividad) void this.accion(() => this.service.marcarUrgente(actividad.id));
  }

  escalar(): void {
    const actividad = this.seleccionado();
    if (!actividad || this.formEscalado.invalid) {
      this.formEscalado.markAllAsTouched();
      return;
    }
    const motivo = String(this.fe['motivo'].value ?? '');
    void this.accion(() => this.service.escalar(actividad.id, motivo))
      .then(() => this.escalamientoAbierto.set(false));
  }

  get ff() { return this.formFinalizacion.controls; }
  get fe() { return this.formEscalado.controls; }
}
