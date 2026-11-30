import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { BrandingService } from '../../core/services/branding.service';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { Personal } from '../personal/personal.model';
import { PersonalService } from '../personal/personal.service';
import {
  DISCLAIMER_INCIDENTES,
  DatosIncidente,
  ESTADOS_INCIDENTE,
  PRIORIDADES_INCIDENTE,
  TIPOS_INCIDENTE,
  Incidente,
  validarIncidente,
} from './incidente.model';
import { IncidentesService } from './incidentes.service';
import { construirIncidentePdf } from './incidente.pdf';

@Component({
  selector: 'app-incidentes',
  standalone: true,
  imports: [ReactiveFormsModule, SearchField, StateView],
  templateUrl: './incidentes.html',
  styleUrl: './incidentes.css',
})
export class Incidentes implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(IncidentesService);
  private readonly residentesService = inject(ResidentesService);
  private readonly personalService = inject(PersonalService);
  private readonly auth = inject(AuthService);
  private readonly branding = inject(BrandingService);

  readonly tipos = TIPOS_INCIDENTE;
  readonly prioridades = PRIORIDADES_INCIDENTE;
  readonly estados = ESTADOS_INCIDENTE;
  readonly disclaimer = DISCLAIMER_INCIDENTES;

  readonly incidentes = signal<Incidente[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly texto = signal('');
  readonly tipoFiltro = signal('');
  readonly prioridadFiltro = signal('');
  readonly estadoFiltro = signal('');
  readonly residenteFiltro = signal('');
  readonly formularioAbierto = signal(false);
  readonly seleccionadoId = signal('');

  readonly puedeRegistrar = computed(() => this.auth.tienePermiso('incidentes.editar'));
  readonly profesionales = computed(() =>
    this.personal().filter((p) => p.rolInterno === 'Medicina' || p.rolInterno === 'Enfermería'));
  readonly seleccionado = computed(() =>
    this.incidentes().find((i) => i.id === this.seleccionadoId()) ?? null);

  readonly filtrados = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    return this.incidentes().filter((i) => {
      const coincide = !texto ||
        `${i.codigo} ${i.tipo} ${i.descripcion} ${i.residenteNombre} ${i.lugar}`.toLowerCase().includes(texto);
      return coincide &&
        (!this.tipoFiltro() || i.tipo === this.tipoFiltro()) &&
        (!this.prioridadFiltro() || i.prioridad === this.prioridadFiltro()) &&
        (!this.estadoFiltro() || i.estado === this.estadoFiltro()) &&
        (!this.residenteFiltro() || i.residenteId === this.residenteFiltro());
    });
  });

  form!: FormGroup;
  formCorreccion!: FormGroup;

  private ahora(): { fecha: string; hora: string } {
    const d = new Date();
    const dos = (n: number) => String(n).padStart(2, '0');
    return {
      fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`,
      hora: `${dos(d.getHours())}:${dos(d.getMinutes())}`,
    };
  }

  ngOnInit(): void {
    const { fecha, hora } = this.ahora();
    this.form = this.fb.group({
      residenteId: ['', Validators.required],
      residenteNombre: [''],
      fecha: [fecha, Validators.required],
      hora: [hora, Validators.required],
      lugar: ['', Validators.required],
      tipo: ['Caída', Validators.required],
      descripcion: ['', Validators.required],
      intervinientes: [[]],
      testigos: [''],
      medidasTomadas: ['', Validators.required],
      familiaresNotificados: [false],
      familiaresDetalle: [''],
      profesionalUid: [''],
      profesionalNombre: [''],
      derivacionMedica: [false],
      derivacionDetalle: [''],
      derivacionDestino: [''],
      seguimiento: [''],
      prioridad: ['Media', Validators.required],
      estado: ['Abierto', Validators.required],
    });
    this.formCorreccion = this.fb.group({
      estado: ['Abierto', Validators.required],
      prioridad: ['Media', Validators.required],
      seguimiento: [''],
      medidasTomadas: [''],
      testigos: [''],
      familiaresNotificados: [false],
      familiaresDetalle: [''],
      derivacionMedica: [false],
      derivacionDetalle: [''],
      derivacionDestino: [''],
      profesionalUid: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }
  get fc() { return this.formCorreccion.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [incidentes, residentes, personal] = await Promise.all([
        this.service.listar(),
        this.residentesService.listar(),
        this.personalService.listar(),
      ]);
      this.incidentes.set(incidentes);
      this.residentes.set(residentes);
      this.personal.set(personal);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    const { fecha, hora } = this.ahora();
    this.form.reset({
      residenteId: '', residenteNombre: '', fecha, hora, lugar: '', tipo: 'Caída',
      descripcion: '', intervinientes: [], testigos: '', medidasTomadas: '',
      familiaresNotificados: false, familiaresDetalle: '', profesionalUid: '', profesionalNombre: '',
      derivacionMedica: false, derivacionDetalle: '', derivacionDestino: '', seguimiento: '',
      prioridad: 'Media', estado: 'Abierto',
    });
    this.seleccionadoId.set('');
    this.error.set('');
    this.formularioAbierto.set(true);
  }

  private nombreResidente(id: string): string {
    const r = this.residentes().find((x) => x.id === id);
    return r ? `${r.apellido}, ${r.nombre}` : '';
  }

  private nombreProfesional(uid: string): string {
    const p = this.personal().find((x) => x.id === uid);
    return p ? `${p.apellido}, ${p.nombre}` : '';
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valores = this.form.value;
    const datos: DatosIncidente = {
      ...valores,
      residenteNombre: this.nombreResidente(valores['residenteId']),
      profesionalNombre: this.nombreProfesional(valores['profesionalUid']),
      intervinientes: Array.isArray(valores['intervinientes']) ? valores['intervinientes'] : [],
    };
    const problema = validarIncidente(datos);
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

  verDetalle(incidente: Incidente): void {
    this.formularioAbierto.set(false);
    this.seleccionadoId.set(incidente.id);
    this.error.set('');
    this.formCorreccion.reset({
      estado: incidente.estado,
      prioridad: incidente.prioridad,
      seguimiento: incidente.seguimiento,
      medidasTomadas: incidente.medidasTomadas,
      testigos: incidente.testigos,
      familiaresNotificados: incidente.familiaresNotificados,
      familiaresDetalle: incidente.familiaresDetalle,
      derivacionMedica: incidente.derivacionMedica,
      derivacionDetalle: incidente.derivacionDetalle,
      derivacionDestino: incidente.derivacionDestino,
      profesionalUid: incidente.profesionalUid,
    });
  }

  async guardarCorreccion(): Promise<void> {
    const incidente = this.seleccionado();
    if (!incidente || this.formCorreccion.invalid) {
      this.formCorreccion.markAllAsTouched();
      return;
    }
    const v = this.formCorreccion.value;
    const cambios = {
      estado: v['estado'],
      prioridad: v['prioridad'],
      seguimiento: String(v['seguimiento'] ?? '').trim(),
      medidasTomadas: String(v['medidasTomadas'] ?? '').trim(),
      testigos: String(v['testigos'] ?? '').trim(),
      familiaresNotificados: v['familiaresNotificados'] === true,
      familiaresDetalle: String(v['familiaresDetalle'] ?? '').trim(),
      derivacionMedica: v['derivacionMedica'] === true,
      derivacionDetalle: String(v['derivacionDetalle'] ?? '').trim(),
      derivacionDestino: String(v['derivacionDestino'] ?? '').trim(),
      profesionalUid: v['profesionalUid'] || '',
      profesionalNombre: this.nombreProfesional(v['profesionalUid'] || ''),
    };
    if (cambios.familiaresNotificados && !incidente.familiaresNotificados) {
      Object.assign(cambios, {
        familiaresNotificadoPor: this.auth.usuario()?.nombre || '',
        familiaresNotificadoEn: new Date().toISOString(),
      });
    }
    if (cambios.derivacionMedica && !cambios.derivacionDetalle) {
      this.error.set('Indicá el detalle de la derivación médica.');
      return;
    }
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.service.actualizar(incidente.id, cambios, incidente.residenteNombre);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  descargarPdf(): void {
    const incidente = this.seleccionado();
    if (!incidente) return;
    const doc = construirIncidentePdf({
      incidente,
      residenteNombre: incidente.residenteNombre,
      residenciaNombre: this.branding.datos().nombre,
      generadoPor: this.auth.usuario()?.nombre || '',
    });
    doc.save(`incidente-${incidente.codigo}.pdf`);
  }
}
