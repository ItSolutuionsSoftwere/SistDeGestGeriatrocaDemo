import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import {
  ACTIVIDADES_DESARROLLO,
  DatosHoraDesarrollo,
  FILTROS_VACIOS,
  RegistroHoraDesarrollo,
  duracionEntreHoras,
  filtrarRegistros,
  formatearCronometro,
  formatearDuracion,
  formatearMonto,
  totalizarPor,
  totalMinutos,
  validarHoraDesarrollo,
  valorEstimado,
} from './hora-desarrollo.model';
import { LicenciaService } from '../../core/licencia/licencia.service';
import { HorasDesarrolloService } from './horas-desarrollo.service';

function hoy(): string {
  return new Date().toLocaleDateString('sv-SE');
}

@Component({
  selector: 'app-horas-desarrollo',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule, ConfirmDialog],
  templateUrl: './horas-desarrollo.html',
  styleUrl: './horas-desarrollo.css',
})
export class HorasDesarrollo implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(HorasDesarrolloService);
  private readonly licenciaService = inject(LicenciaService);
  private intervalo?: number;

  readonly actividades = ACTIVIDADES_DESARROLLO;
  readonly formatearDuracion = formatearDuracion;
  readonly formatearMonto = formatearMonto;

  readonly esLicenciaFinal = this.licenciaService.esFinal;
  readonly registros = signal<RegistroHoraDesarrollo[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly formularioAbierto = signal(true);
  readonly editando = signal<RegistroHoraDesarrollo | null>(null);
  readonly confirmandoId = signal('');
  readonly registroEnCurso = signal<RegistroHoraDesarrollo | null>(null);
  readonly tick = signal(0);
  readonly filtros = signal({ ...FILTROS_VACIOS });
  readonly valorHora = signal(40000);
  readonly moneda = signal('ARS');

  form = this.fb.group({
    proyecto: ['', Validators.required],
    fecha: [hoy(), Validators.required],
    horaInicio: [''],
    horaFin: [''],
    modulo: ['', Validators.required],
    actividad: [this.actividades[0] as string, Validators.required],
    descripcion: ['', Validators.required],
    horas: [0, [Validators.required, Validators.min(0)]],
    minutos: [0, [Validators.min(0), Validators.max(59)]],
    observaciones: [''],
  });

  formValorHora = this.fb.group({
    valorHora: [40000, [Validators.required, Validators.min(1)]],
  });

  readonly tiempoCronometro = computed(() => {
    this.tick();
    const activo = this.registroEnCurso();
    if (!activo) return '00:00:00';
    const acumulado = activo.cronometroAcumuladoMs ?? 0;
    const corriendo = !activo.cronometroPausado && activo.cronometroInicioMs
      ? Date.now() - activo.cronometroInicioMs
      : 0;
    return formatearCronometro(acumulado + corriendo);
  });
  readonly filtrados = computed(() => filtrarRegistros(this.registros(), this.filtros()));
  readonly totalGeneral = computed(() => totalMinutos(this.filtrados()));
  readonly porProyecto = computed(() => totalizarPor(this.filtrados(), 'proyecto'));
  readonly porModulo = computed(() => totalizarPor(this.filtrados(), 'modulo'));
  readonly porActividad = computed(() => totalizarPor(this.filtrados(), 'actividad'));
  readonly estimado = computed(() => valorEstimado(this.totalGeneral(), this.valorHora()));
  readonly proyectos = computed(() => [...new Set(this.registros().map((r) => r.proyecto))].sort());
  readonly modulos = computed(() => [...new Set(this.registros().map((r) => r.modulo))].sort());
  readonly resumenMensual = computed(() => this.totalDelPeriodo(this.filtros().hasta || hoy(), 7));
  readonly resumenAnual = computed(() => this.totalDelPeriodo(this.filtros().hasta || hoy(), 4));

  ngOnInit(): void {
    void this.cargar();
    this.intervalo = window.setInterval(() => this.tick.update((n) => n + 1), 1000);
  }

  ngOnDestroy(): void {
    if (this.intervalo !== undefined) window.clearInterval(this.intervalo);
  }

  private totalDelPeriodo(fecha: string, longitud: number): number {
    const prefijo = fecha.slice(0, longitud);
    return totalMinutos(this.registros().filter((r) => r.fecha.startsWith(prefijo)));
  }

  private async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [registros, enCurso, configuracion] = await Promise.all([
        this.service.listar(),
        this.service.obtenerEnCurso(),
        this.service.obtenerValorHora(),
      ]);
      this.registros.set(registros);
      this.registroEnCurso.set(enCurso);
      this.valorHora.set(configuracion.valorHora);
      this.moneda.set(configuracion.moneda);
      this.formValorHora.patchValue({ valorHora: configuracion.valorHora });
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  private datosFormulario(): DatosHoraDesarrollo {
    return this.form.getRawValue() as DatosHoraDesarrollo;
  }

  private aplicarRegistro(registro: RegistroHoraDesarrollo): void {
    this.form.patchValue({
      proyecto: registro.proyecto,
      fecha: registro.fecha,
      horaInicio: registro.horaInicio,
      horaFin: registro.horaFin,
      modulo: registro.modulo,
      actividad: registro.actividad,
      descripcion: registro.descripcion,
      horas: registro.horas,
      minutos: registro.minutos,
      observaciones: registro.observaciones,
    });
  }

  limpiarFiltros(): void {
    this.filtros.set({ ...FILTROS_VACIOS });
    this.mensaje.set('Filtros limpiados.');
  }

  calcularDesdeHorarios(): void {
    const datos = this.datosFormulario();
    const duracion = duracionEntreHoras(datos.horaInicio, datos.horaFin);
    if (!duracion) {
      this.error.set('Revisá las horas: la finalización debe ser posterior al inicio.');
      return;
    }
    this.error.set('');
    this.form.patchValue(duracion);
    this.mensaje.set('Duración calculada. Podés corregirla manualmente antes de guardar.');
  }

  abrirNuevo(): void {
    this.form.reset({
      proyecto: '',
      fecha: hoy(),
      horaInicio: '',
      horaFin: '',
      modulo: '',
      actividad: this.actividades[0],
      descripcion: '',
      horas: 0,
      minutos: 0,
      observaciones: '',
    });
    this.editando.set(null);
    this.mensaje.set('');
    this.error.set('');
    this.formularioAbierto.set(true);
  }

  abrirEditar(registro: RegistroHoraDesarrollo): void {
    this.editando.set(registro);
    this.aplicarRegistro(registro);
    this.mensaje.set('');
    this.error.set('');
    this.formularioAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.editando.set(null);
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.datosFormulario();
    const problema = validarHoraDesarrollo(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');
    try {
      const actual = this.editando();
      const finalizar = !!actual && actual.estado === 'En curso' && !!datos.horaFin;
      if (actual) await this.service.actualizar(actual.id, datos, finalizar);
      else await this.service.crear(datos);
      this.mensaje.set('Registro guardado correctamente.');
      this.cerrarFormulario();
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async iniciarCronometro(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const datos = this.datosFormulario();
    const problema = validarHoraDesarrollo(datos);
    if (problema) {
      this.error.set(problema);
      return;
    }
    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');
    try {
      const activo = await this.service.iniciarCronometro(datos);
      this.registroEnCurso.set(activo);
      this.mensaje.set('Tarea iniciada. El tiempo queda guardado en Firestore ante cualquier recarga.');
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async iniciarTareaRapida(tipo: 'pruebas' | 'actualizacion'): Promise<void> {
    const ahora = new Date();
    this.form.patchValue({
      proyecto: 'Sistema de gestión y administración para residencias geriátricas (IT Solutions)',
      fecha: ahora.toLocaleDateString('sv-SE'),
      horaInicio: ahora.toTimeString().slice(0, 5),
      horaFin: '',
      modulo: tipo === 'pruebas' ? 'Pruebas generales del sistema' : 'Actualizaciones y reportes',
      actividad: tipo === 'pruebas' ? 'Mantenimiento' : 'Actualización',
      descripcion: tipo === 'pruebas'
        ? 'Pruebas y validación general del sistema.'
        : 'Actualizaciones y reportes realizados sobre el sistema.',
      horas: 0,
      minutos: 0,
      observaciones: tipo === 'pruebas'
        ? 'Sesión de pruebas iniciada desde el cronómetro.'
        : 'Trabajo de desarrollo registrado una vez actualizado el sistema.',
    });
    await this.iniciarCronometro();
  }

  async pausarCronometro(): Promise<void> {
    const activo = this.registroEnCurso();
    if (!activo) return;
    this.guardando.set(true);
    try {
      await this.service.pausarCronometro(activo);
      this.mensaje.set('Cronómetro pausado.');
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async reanudarCronometro(): Promise<void> {
    const activo = this.registroEnCurso();
    if (!activo) return;
    this.guardando.set(true);
    try {
      await this.service.reanudarCronometro(activo);
      this.mensaje.set('Cronómetro reanudado.');
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async finalizarCronometro(): Promise<void> {
    const activo = this.registroEnCurso();
    if (!activo) return;
    this.guardando.set(true);
    try {
      const finalizado = await this.service.finalizarCronometro(activo);
      this.registroEnCurso.set(null);
      this.editando.set(finalizado);
      this.aplicarRegistro(finalizado);
      this.formularioAbierto.set(true);
      this.mensaje.set('Tiempo guardado. Revisalo y corregilo si hace falta antes de cerrar.');
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirEliminar(registro: RegistroHoraDesarrollo): void {
    this.confirmandoId.set(registro.id);
  }

  cancelarEliminar(): void {
    this.confirmandoId.set('');
  }

  async confirmarEliminar(): Promise<void> {
    const id = this.confirmandoId();
    if (!id) return;
    try {
      await this.service.eliminar(id);
      this.mensaje.set('Registro eliminado.');
      await this.cargar();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.cancelarEliminar();
    }
  }

  async guardarValorHora(): Promise<void> {
    if (this.formValorHora.invalid) {
      this.formValorHora.markAllAsTouched();
      return;
    }
    const valor = Number(this.formValorHora.getRawValue().valorHora);
    try {
      await this.service.guardarValorHora(valor);
      this.valorHora.set(valor);
      this.mensaje.set('Valor de referencia actualizado.');
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  async activarProductoFinal(usuario: string, password: string): Promise<void> {
    this.error.set('');
    this.mensaje.set('');
    try {
      await this.licenciaService.activarFinal(usuario, password);
      this.mensaje.set('Producto activado en versión final. Los registros de horas se conservaron.');
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  async descargarInforme(): Promise<void> {
    this.error.set('');
    const { descargarInformePdf } = await import('./horas-desarrollo.pdf');
    descargarInformePdf({
      proyecto: this.filtros().proyecto,
      desde: this.filtros().desde,
      hasta: this.filtros().hasta,
      registros: this.filtrados(),
      totalMinutos: this.totalGeneral(),
      valorHora: this.valorHora(),
      moneda: this.moneda(),
      porActividad: this.porActividad(),
      generadoEl: new Date().toLocaleString('es-AR'),
    });
    this.mensaje.set('Informe PDF generado.');
  }
}
