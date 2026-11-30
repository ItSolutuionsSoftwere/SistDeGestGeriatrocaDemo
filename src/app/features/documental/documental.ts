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
  CLASIFICACIONES_DOCUMENTO,
  DISCLAIMER_ACEPTACION,
  ESTADOS_DOCUMENTO,
  MAX_ADJUNTOS_DOCUMENTO,
  NIVELES_ACCESO,
  SUJETOS_DOCUMENTO,
  TIPOS_DOCUMENTO,
  AdjuntoDocumento,
  CambiosDocumento,
  DatosDocumento,
  Documento,
  SujetoDocumentoTipo,
  TipoAceptacion,
  estadoVencimiento,
  hoyIso,
  validarAdjuntoDocumento,
  validarDocumento,
} from './documento.model';
import { DocumentalService } from './documental.service';

@Component({
  selector: 'app-documental',
  standalone: true,
  imports: [ReactiveFormsModule, SearchField, StateView],
  templateUrl: './documental.html',
  styleUrl: './documental.css',
})
export class Documental implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(DocumentalService);
  private readonly residentesService = inject(ResidentesService);
  private readonly personalService = inject(PersonalService);
  private readonly auth = inject(AuthService);

  readonly tipos = TIPOS_DOCUMENTO;
  readonly clasificaciones = CLASIFICACIONES_DOCUMENTO;
  readonly estados = ESTADOS_DOCUMENTO;
  readonly niveles = NIVELES_ACCESO;
  readonly sujetos = SUJETOS_DOCUMENTO;
  readonly maxAdjuntos = MAX_ADJUNTOS_DOCUMENTO;
  readonly disclaimerAceptacion = DISCLAIMER_ACEPTACION;

  readonly documentos = signal<Documento[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly formularioAbierto = signal(false);
  readonly seleccionadoId = signal('');
  readonly edicionAbierta = signal(false);
  readonly aceptacionAbierta = signal(false);
  readonly archivos = signal<File[]>([]);
  readonly texto = signal('');
  readonly tipoFiltro = signal('');
  readonly clasificacionFiltro = signal('');
  readonly sujetoFiltro = signal('');
  readonly nivelFiltro = signal('');
  readonly estadoFiltro = signal('');
  readonly vencimientoFiltro = signal('');

  readonly puedeEditar = computed(() => this.auth.tienePermiso('documentos.editar'));
  readonly puedeAdministrar = computed(() => this.auth.tienePermiso('documentos.administrar'));

  readonly filtrados = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    return this.documentos().filter((d) => {
      const coincide = !texto ||
        `${d.titulo} ${d.tipoDocumento} ${d.clasificacion} ${d.sujetoNombre}`.toLowerCase().includes(texto);
      return coincide &&
        (!this.tipoFiltro() || d.tipoDocumento === this.tipoFiltro()) &&
        (!this.clasificacionFiltro() || d.clasificacion === this.clasificacionFiltro()) &&
        (!this.sujetoFiltro() || d.sujetoTipo === this.sujetoFiltro()) &&
        (!this.nivelFiltro() || d.nivelAcceso === this.nivelFiltro()) &&
        (!this.estadoFiltro() || d.estado === this.estadoFiltro()) &&
        (!this.vencimientoFiltro() || this.vencimiento(d) === this.vencimientoFiltro());
    });
  });

  readonly alertas = computed(() => this.documentos()
    .filter((d) => this.esAlertaVencimiento(d))
    .sort((a, b) => (a.fechaVencimiento || '').localeCompare(b.fechaVencimiento || '')));

  readonly seleccionado = computed(() =>
    this.documentos().find((d) => d.id === this.seleccionadoId()) ?? null);

  form!: FormGroup;
  formEdicion!: FormGroup;
  formAceptacion!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      titulo: ['', Validators.required],
      tipoDocumento: ['Documentación de ingreso', Validators.required],
      clasificacion: ['Administrativo', Validators.required],
      sujetoTipo: ['residente', Validators.required],
      sujetoId: [''],
      sujetoNombre: [''],
      responsableUid: [''],
      responsableNombre: [''],
      fechaDocumento: [hoyIso()],
      fechaVencimiento: [''],
      diasAnticipacion: [15, Validators.required],
      estado: ['Vigente', Validators.required],
      nivelAcceso: ['Interno', Validators.required],
      requiereAceptacion: [false],
    });
    this.formEdicion = this.fb.group({
      titulo: ['', Validators.required],
      tipoDocumento: ['', Validators.required],
      clasificacion: ['', Validators.required],
      sujetoNombre: [''],
      responsableUid: [''],
      responsableNombre: [''],
      fechaDocumento: [''],
      fechaVencimiento: [''],
      diasAnticipacion: [15, Validators.required],
      estado: ['Vigente', Validators.required],
      nivelAcceso: ['Interno', Validators.required],
      requiereAceptacion: [false],
    });
    this.formAceptacion = this.fb.group({
      tipo: ['Conformidad', Validators.required],
      observaciones: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  vencimiento(doc: Documento): string {
    return estadoVencimiento(doc);
  }

  esAlertaVencimiento(doc: Documento): boolean {
    if (doc.estado === 'Inactivo' || doc.estado === 'Sustituido') return false;
    const estado = estadoVencimiento(doc);
    return estado === 'Vencido' || estado === 'Próximo a vencer';
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [documentos, residentes, personal] = await Promise.all([
        this.service.listar(),
        this.residentesService.listar(),
        this.personalService.listar(),
      ]);
      this.documentos.set(documentos);
      this.residentes.set(residentes);
      this.personal.set(personal);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.form.reset({
      titulo: '', tipoDocumento: 'Documentación de ingreso', clasificacion: 'Administrativo',
      sujetoTipo: 'residente', sujetoId: '', sujetoNombre: '', responsableUid: '', responsableNombre: '',
      fechaDocumento: hoyIso(), fechaVencimiento: '', diasAnticipacion: 15,
      estado: 'Vigente', nivelAcceso: 'Interno', requiereAceptacion: false,
    });
    this.archivos.set([]);
    this.error.set('');
    this.formularioAbierto.set(true);
  }

  onSujetoTipo(): void {
    this.form.patchValue({ sujetoId: '', sujetoNombre: '' });
  }

  onSujeto(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const tipo = this.form.controls['sujetoTipo'].value as SujetoDocumentoTipo;
    if (tipo === 'residente') {
      const r = this.residentes().find((x) => x.id === id);
      this.form.patchValue({ sujetoId: id, sujetoNombre: r ? `${r.apellido}, ${r.nombre}` : '' });
    } else if (tipo === 'personal') {
      const p = this.personal().find((x) => x.id === id);
      this.form.patchValue({ sujetoId: id, sujetoNombre: p ? `${p.apellido}, ${p.nombre}` : '' });
    }
  }

  onResponsable(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    const p = this.personal().find((x) => x.id === id);
    this.form.patchValue({
      responsableUid: id,
      responsableNombre: p ? `${p.apellido}, ${p.nombre}` : '',
    });
  }

  seleccionarArchivos(event: Event): void {
    const seleccionados = Array.from((event.target as HTMLInputElement).files ?? []);
    for (const archivo of seleccionados) {
      const problema = validarAdjuntoDocumento(archivo);
      if (problema) { this.error.set(problema); return; }
    }
    this.error.set('');
    this.archivos.set(seleccionados.slice(0, this.maxAdjuntos));
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.value;
    const datosBase = {
      titulo: String(v['titulo']).trim(),
      tipoDocumento: v['tipoDocumento'],
      clasificacion: v['clasificacion'],
      sujetoTipo: v['sujetoTipo'],
      sujetoId: v['sujetoId'] || '',
      sujetoNombre: v['sujetoNombre'] || '',
      responsableUid: v['responsableUid'] || '',
      responsableNombre: v['responsableNombre'] || '',
      fechaDocumento: v['fechaDocumento'] || '',
      fechaVencimiento: v['fechaVencimiento'] || '',
      diasAnticipacion: Number(v['diasAnticipacion']),
      estado: v['estado'],
      nivelAcceso: v['nivelAcceso'],
      requiereAceptacion: v['requiereAceptacion'] === true,
    };
    const problema = validarDocumento({ ...datosBase, adjuntos: [] });
    if (problema) { this.error.set(problema); return; }

    this.guardando.set(true);
    try {
      const id = this.service.nuevoId();
      const adjuntos: AdjuntoDocumento[] = [];
      for (const archivo of this.archivos()) {
        adjuntos.push(await this.service.subirAdjunto(id, archivo));
      }
      const datos: DatosDocumento = { ...datosBase, adjuntos };
      await this.service.crear(datos, id);
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  verDetalle(doc: Documento): void {
    this.formularioAbierto.set(false);
    this.seleccionadoId.set(doc.id);
    this.aceptacionAbierta.set(false);
    this.edicionAbierta.set(false);
    this.error.set('');
    void this.service.registrarAcceso(doc.id).catch((e: unknown) => this.error.set((e as Error).message));
  }

  abrirEdicion(): void {
    const doc = this.seleccionado();
    if (!doc) return;
    this.formEdicion.reset({
      titulo: doc.titulo, tipoDocumento: doc.tipoDocumento, clasificacion: doc.clasificacion,
      sujetoNombre: doc.sujetoNombre, responsableUid: doc.responsableUid, responsableNombre: doc.responsableNombre,
      fechaDocumento: doc.fechaDocumento, fechaVencimiento: doc.fechaVencimiento,
      diasAnticipacion: doc.diasAnticipacion, estado: doc.estado, nivelAcceso: doc.nivelAcceso,
      requiereAceptacion: doc.requiereAceptacion,
    });
    this.edicionAbierta.set(true);
  }

  async guardarEdicion(): Promise<void> {
    const doc = this.seleccionado();
    if (!doc || this.formEdicion.invalid) { this.formEdicion.markAllAsTouched(); return; }
    const v = this.formEdicion.value;
    const cambios: CambiosDocumento = {
      titulo: String(v['titulo']).trim(), tipoDocumento: v['tipoDocumento'], clasificacion: v['clasificacion'],
      sujetoNombre: v['sujetoNombre'], responsableUid: v['responsableUid'], responsableNombre: v['responsableNombre'],
      fechaDocumento: v['fechaDocumento'], fechaVencimiento: v['fechaVencimiento'],
      diasAnticipacion: Number(v['diasAnticipacion']), estado: v['estado'], nivelAcceso: v['nivelAcceso'],
      requiereAceptacion: v['requiereAceptacion'] === true,
    };
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.service.actualizar(doc.id, cambios);
      this.edicionAbierta.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async registrarAceptacion(): Promise<void> {
    const doc = this.seleccionado();
    if (!doc || this.formAceptacion.invalid) { this.formAceptacion.markAllAsTouched(); return; }
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.service.registrarAceptacion(
        doc.id,
        this.formAceptacion.controls['tipo'].value as TipoAceptacion,
        String(this.formAceptacion.controls['observaciones'].value ?? ''));
      this.aceptacionAbierta.set(false);
      this.formAceptacion.reset({ tipo: 'Conformidad', observaciones: '' });
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
