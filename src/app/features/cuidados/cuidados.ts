import { Component, OnInit, inject, computed, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { CuidadosService } from './cuidados.service';
import {
  DatosCuidado,
  RegistroCuidado,
  TIPOS_CUIDADO,
  TURNOS_CUIDADO,
  TipoCuidado,
  validarCuidado,
} from './cuidado.model';

@Component({
  selector: 'app-cuidados',
  standalone: true,
  imports: [ReactiveFormsModule, SearchField, StateView],
  templateUrl: './cuidados.html',
  styleUrl: './cuidados.css',
})
export class Cuidados implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(CuidadosService);
  private readonly residentesService = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly tipos = TIPOS_CUIDADO;
  readonly turnos = TURNOS_CUIDADO;
  readonly registros = signal<RegistroCuidado[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly texto = signal('');
  readonly residenteFiltro = signal('');
  readonly tipoFiltro = signal<TipoCuidado | ''>('');
  readonly formularioAbierto = signal(false);
  readonly puedeRegistrar = computed(() => this.auth.tienePermiso('cuidados.editar'));

  readonly filtrados = computed(() => {
    const texto = this.texto().trim().toLowerCase();
    const residenteId = this.residenteFiltro();
    const tipo = this.tipoFiltro();
    return this.registros().filter((r) => {
      const coincideTexto = !texto ||
        `${r.residenteNombre} ${r.observaciones} ${r.evolucion}`.toLowerCase().includes(texto);
      return coincideTexto && (!residenteId || r.residenteId === residenteId) && (!tipo || r.tipo === tipo);
    });
  });

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      residenteId: ['', Validators.required],
      tipo: ['Control diario', Validators.required],
      fecha: [new Date().toISOString().slice(0, 10), Validators.required],
      turno: ['Mañana', Validators.required],
      observaciones: ['', Validators.required],
      evolucion: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [registros, residentes] = await Promise.all([
        this.service.listar(),
        this.residentesService.listar(),
      ]);
      this.registros.set(registros);
      this.residentes.set(residentes);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.form.reset({
      tipo: 'Control diario',
      fecha: new Date().toISOString().slice(0, 10),
      turno: 'Mañana',
    });
    this.formularioAbierto.set(true);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosCuidado = this.form.value;
    const errorValidacion = validarCuidado(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    const residente = this.residentes().find((r) => r.id === datos.residenteId);
    if (!residente) {
      this.error.set('El residente seleccionado no está disponible.');
      return;
    }

    this.guardando.set(true);
    try {
      await this.service.crear(datos, `${residente.apellido}, ${residente.nombre}`);
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
