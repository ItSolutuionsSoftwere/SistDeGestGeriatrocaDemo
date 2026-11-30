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
  AdjuntoNovedad,
  CLASIFICACIONES_NOVEDAD,
  DatosNovedad,
  ESTADOS_NOVEDAD,
  MAX_ADJUNTOS_NOVEDAD,
  Novedad,
  EstadoNovedad,
  validarAdjunto,
  validarNovedad,
} from './novedad.model';
import {
  DatosEntregaTurno,
  EntregaTurno,
  TURNOS_ENTREGA,
  lineasATareas,
  validarEntrega,
  validarRecepcion,
} from './entrega-turno.model';
import { NovedadesService } from './novedades.service';

type Vista = 'novedades' | 'turnos';

@Component({
  selector: 'app-novedades',
  standalone: true,
  imports: [ReactiveFormsModule, SearchField, StateView],
  templateUrl: './novedades.html',
  styleUrl: './novedades.css',
})
export class Novedades implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(NovedadesService);
  private readonly residentesService = inject(ResidentesService);
  private readonly personalService = inject(PersonalService);
  private readonly auth = inject(AuthService);

  readonly clasificaciones = CLASIFICACIONES_NOVEDAD;
  readonly estados = ESTADOS_NOVEDAD;
  readonly turnos = TURNOS_ENTREGA;
  readonly maxAdjuntos = MAX_ADJUNTOS_NOVEDAD;

  readonly vista = signal<Vista>('novedades');
  readonly novedades = signal<Novedad[]>([]);
  readonly entregas = signal<EntregaTurno[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly texto = signal('');
  readonly clasificacionFiltro = signal('');
  readonly estadoFiltro = signal('');
  readonly residenteFiltro = signal('');
  readonly formularioNovedadAbierto = signal(false);
  readonly formularioEntregaAbierto = signal(false);
  readonly recepcionId = signal('');
  readonly archivos = signal<File[]>([]);

  readonly puedeRegistrar = computed(() => this.auth.tienePermiso('novedades.editar'));
  readonly puedeEntregar = computed(() => this.auth.tienePermiso('turnos.entregar'));
  readonly puedeRecibir = computed(() => this.auth.tienePermiso('turnos.recibir'));

  readonly novedadesFiltradas = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    const clasificacion = this.clasificacionFiltro();
    const estado = this.estadoFiltro();
    const residenteId = this.residenteFiltro();
    return this.novedades().filter((n) => {
      const coincideTexto = !texto ||
        `${n.titulo} ${n.observaciones} ${n.autorNombre} ${n.responsableNombre}`.toLowerCase().includes(texto);
      return coincideTexto &&
        (!clasificacion || n.clasificacion === clasificacion) &&
        (!estado || n.estado === estado) &&
        (!residenteId || n.residenteId === residenteId);
    });
  });

  readonly novedadesAbiertas = computed(() =>
    this.novedades().filter((n) => n.estado !== 'Resuelta'));
  readonly entregasPendientes = computed(() =>
    this.entregas().filter((e) => !e.confirmada));

  formNovedad!: FormGroup;
  formEntrega!: FormGroup;
  formRecepcion!: FormGroup;

  ngOnInit(): void {
    this.formNovedad = this.fb.group({
      titulo: ['', Validators.required],
      clasificacion: ['Asistencial', Validators.required],
      residenteId: [''],
      observaciones: ['', Validators.required],
      responsableUid: [''],
      estado: ['Pendiente', Validators.required],
    });
    this.formEntrega = this.fb.group({
      turnoEntregado: ['Mañana', Validators.required],
      turnoRecibido: ['Tarde', Validators.required],
      resumen: ['', Validators.required],
      tareasTexto: [''],
      observacionesEntrega: [''],
    });
    this.formRecepcion = this.fb.group({
      tareasTexto: [''],
      observacionesRecepcion: ['', Validators.required],
    });
    void this.cargar();
  }

  get fn() { return this.formNovedad.controls; }
  get fe() { return this.formEntrega.controls; }
  get fr() { return this.formRecepcion.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [novedades, entregas, residentes, personal] = await Promise.all([
        this.service.listarNovedades(),
        this.service.listarEntregas(),
        this.residentesService.listar(),
        this.personalService.listar(),
      ]);
      this.novedades.set(novedades);
      this.entregas.set(entregas);
      this.residentes.set(residentes);
      this.personal.set(personal);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevaNovedad(): void {
    this.formNovedad.reset({
      titulo: '', clasificacion: 'Asistencial', residenteId: '',
      observaciones: '', responsableUid: '', estado: 'Pendiente',
    });
    this.archivos.set([]);
    this.error.set('');
    this.formularioNovedadAbierto.set(true);
  }

  seleccionarArchivos(event: Event): void {
    const seleccionados = Array.from((event.target as HTMLInputElement).files ?? []);
    for (const archivo of seleccionados) {
      const problema = validarAdjunto(archivo);
      if (problema) {
        this.error.set(problema);
        return;
      }
    }
    this.error.set('');
    this.archivos.set(seleccionados.slice(0, this.maxAdjuntos));
  }

  async guardarNovedad(): Promise<void> {
    this.error.set('');
    if (this.formNovedad.invalid) {
      this.formNovedad.markAllAsTouched();
      return;
    }

    const valores = this.formNovedad.value;
    const residente = this.residentes().find((r) => r.id === valores['residenteId']);
    if (valores['residenteId'] && !residente) {
      this.error.set('El residente seleccionado no está disponible.');
      return;
    }
    const responsable = this.personal().find((p) => p.id === valores['responsableUid']);

    const datos: DatosNovedad = {
      titulo: String(valores['titulo']).trim(),
      clasificacion: valores['clasificacion'],
      residenteId: valores['residenteId'] || '',
      observaciones: String(valores['observaciones']).trim(),
      responsableUid: valores['responsableUid'] || '',
      responsableNombre: responsable ? `${responsable.apellido}, ${responsable.nombre}` : '',
      estado: valores['estado'],
      adjuntos: [],
    };
    const problema = validarNovedad(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }

    this.guardando.set(true);
    try {
      const id = this.service.nuevoIdNovedad();
      const adjuntos: AdjuntoNovedad[] = [];
      for (const archivo of this.archivos()) {
        adjuntos.push(await this.service.subirAdjunto(id, archivo));
      }
      await this.service.crearNovedad({ ...datos, adjuntos }, id);
      this.formularioNovedadAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async cambiarEstado(novedad: Novedad, estado: EstadoNovedad): Promise<void> {
    this.error.set('');
    try {
      await this.service.cambiarEstado(novedad.id, estado);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  asignarResponsable(novedad: Novedad, event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const persona = this.personal().find((p) => p.id === id);
    void this.service
      .asignarResponsable(novedad.id, id, persona ? `${persona.apellido}, ${persona.nombre}` : '')
      .then(() => this.cargar())
      .catch((e: unknown) => this.error.set((e as Error).message));
  }

  abrirNuevaEntrega(): void {
    this.formEntrega.reset({
      turnoEntregado: 'Mañana', turnoRecibido: 'Tarde',
      resumen: '', tareasTexto: '', observacionesEntrega: '',
    });
    this.error.set('');
    this.formularioEntregaAbierto.set(true);
  }

  async guardarEntrega(): Promise<void> {
    this.error.set('');
    if (this.formEntrega.invalid) {
      this.formEntrega.markAllAsTouched();
      return;
    }
    const valores = this.formEntrega.value;
    const datos: DatosEntregaTurno = {
      turnoEntregado: valores['turnoEntregado'],
      turnoRecibido: valores['turnoRecibido'],
      resumen: String(valores['resumen']).trim(),
      tareasPendientes: lineasATareas(String(valores['tareasTexto'] ?? '')),
      observacionesEntrega: String(valores['observacionesEntrega'] ?? '').trim(),
    };
    const problema = validarEntrega(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }
    this.guardando.set(true);
    try {
      await this.service.crearEntrega(datos);
      this.formularioEntregaAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  abrirRecepcion(entrega: EntregaTurno): void {
    this.formRecepcion.reset({
      tareasTexto: entrega.tareasPendientes.join('\n'),
      observacionesRecepcion: '',
    });
    this.error.set('');
    this.recepcionId.set(entrega.id);
  }

  async guardarRecepcion(): Promise<void> {
    const id = this.recepcionId();
    if (!id || this.formRecepcion.invalid) {
      this.formRecepcion.markAllAsTouched();
      return;
    }
    const datos = {
      tareasPendientes: lineasATareas(String(this.fr['tareasTexto'].value ?? '')),
      observacionesRecepcion: String(this.fr['observacionesRecepcion'].value ?? '').trim(),
    };
    const problema = validarRecepcion(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }
    this.guardando.set(true);
    try {
      await this.service.confirmarRecepcion(id, datos);
      this.recepcionId.set('');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
