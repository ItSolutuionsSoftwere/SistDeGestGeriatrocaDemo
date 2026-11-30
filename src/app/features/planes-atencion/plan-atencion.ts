import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { StateView } from '../../shared/components/state-view/state-view';
import { SearchField } from '../../shared/components/search-field/search-field';
import { Residente } from '../residentes/residente.model';
import { ResidentesService } from '../residentes/residentes.service';
import { Personal } from '../personal/personal.model';
import { PersonalService } from '../personal/personal.service';
import { Actividad } from '../agenda/actividad.model';
import { RegistroCuidado } from '../cuidados/cuidado.model';
import { PlanAtencionService } from './plan-atencion.service';
import {
  DISCLAIMER_PLAN, ESTADOS_OBJETIVO, ESTADOS_PLAN, ActividadPlan, PlanAtencion,
  actividadesDesdeLineas, hoyIso, objetivosDesdeLineas, validarPlan,
} from './plan-atencion.model';

@Component({
  selector: 'app-plan-atencion',
  standalone: true,
  imports: [ReactiveFormsModule, StateView, SearchField],
  templateUrl: './plan-atencion.html',
  styleUrl: './plan-atencion.css',
})
export class PlanAtencionComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(PlanAtencionService);
  private readonly residentesService = inject(ResidentesService);
  private readonly personalService = inject(PersonalService);

  readonly estadosPlan = ESTADOS_PLAN;
  readonly estadosObjetivo = ESTADOS_OBJETIVO;
  readonly disclaimer = DISCLAIMER_PLAN;
  readonly planes = signal<PlanAtencion[]>([]);
  readonly residentes = signal<Residente[]>([]);
  readonly personal = signal<Personal[]>([]);
  readonly profesionales = computed(() =>
    this.personal().filter((p) => (p.rolInterno === 'Medicina' || p.rolInterno === 'Enfermería') && p.estado === 'Activo'));
  readonly cuidados = signal<RegistroCuidado[]>([]);
  readonly agenda = signal<Actividad[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly texto = signal('');
  readonly formularioAbierto = signal(false);
  readonly seleccionadoId = signal('');
  readonly puedeGestionar = computed(() => this.service.puedeGestionar());

  readonly filtrados = computed(() => {
    const t = this.texto().trim().toLowerCase();
    return this.planes().filter((p) => !t || `${p.titulo} ${p.residenteNombre} ${p.profesionalResponsableNombre}`.toLowerCase().includes(t));
  });
  readonly seleccionado = computed(() => this.planes().find((p) => p.id === this.seleccionadoId()) ?? null);

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      residenteId: ['', Validators.required],
      titulo: ['', Validators.required],
      profesionalResponsableUid: ['', Validators.required],
      frecuenciaControles: ['Mensual', Validators.required],
      objetivosTexto: ['', Validators.required],
      actividadesTexto: [''],
      observaciones: [''],
      seguimiento: [''],
      fechaRevision: [hoyIso(), Validators.required],
      fechaInicio: [hoyIso()],
    });
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true); this.error.set('');
    try {
      const [planes, residentes, personal, cuidados, agenda] = await Promise.all([
        this.service.listar(), this.residentesService.listar(), this.personalService.listar(),
        this.service.listarCuidados(), this.service.listarAgenda(),
      ]);
      this.planes.set(planes); this.residentes.set(residentes); this.personal.set(personal);
      this.cuidados.set(cuidados); this.agenda.set(agenda);
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.cargando.set(false); }
  }

  abrirNuevo(): void { this.form.reset({ residenteId: '', titulo: '', profesionalResponsableUid: '', frecuenciaControles: 'Mensual', objetivosTexto: '', actividadesTexto: '', observaciones: '', seguimiento: '', fechaRevision: hoyIso(), fechaInicio: hoyIso() }); this.formularioAbierto.set(true); }

  private nombreResidente(id: string): string { const r = this.residentes().find((x) => x.id === id); return r ? `${r.apellido}, ${r.nombre}` : ''; }
  private profesionalNombre(id: string): string { const p = this.profesionales().find((x) => x.id === id); return p ? `${p.apellido}, ${p.nombre}` : ''; }

  async guardar(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.value;
    const responsableUid = v['profesionalResponsableUid'];
    const datos = {
      residenteId: v['residenteId'],
      titulo: String(v['titulo']).trim(),
      objetivos: objetivosDesdeLineas(String(v['objetivosTexto'] ?? '')),
      actividades: actividadesDesdeLineas(String(v['actividadesTexto'] ?? ''), v['frecuenciaControles']),
      frecuenciaControles: v['frecuenciaControles'],
      responsables: responsableUid ? [{ uid: responsableUid, nombre: this.profesionalNombre(responsableUid), rolInterno: this.profesionales().find((p) => p.id === responsableUid)?.rolInterno ?? '' }] : [],
      profesionalResponsableUid: responsableUid,
      profesionalResponsableNombre: this.profesionalNombre(responsableUid),
      observaciones: v['observaciones'] || '',
      seguimiento: v['seguimiento'] || '',
      fechaRevision: v['fechaRevision'],
      fechaInicio: v['fechaInicio'] || hoyIso(),
    };
    const problema = validarPlan(datos);
    if (problema) { this.error.set(problema); return; }
    this.guardando.set(true); this.error.set('');
    try {
      const id = this.service.nuevoId();
      await this.service.crear(datos, id, this.nombreResidente(datos.residenteId));
      this.formularioAbierto.set(false);
      await this.cargar();
      this.seleccionadoId.set(id);
    } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.guardando.set(false); }
  }

  verDetalle(p: PlanAtencion): void { this.formularioAbierto.set(false); this.seleccionadoId.set(p.id); this.error.set(''); }

  async validar(p: PlanAtencion): Promise<void> { await this.accion(() => this.service.validar(p.id)); }
  async generarAgenda(p: PlanAtencion): Promise<void> { await this.accion(() => this.service.generarTareasAgenda(p)); }

  async registrarCumplimiento(p: PlanAtencion, actividad: ActividadPlan): Promise<void> {
    await this.accion(() => this.service.registrarCumplimiento(p, actividad, `Cumplimiento de ${actividad.titulo}`));
  }

  private async accion(operacion: () => Promise<unknown>): Promise<void> {
    this.guardando.set(true); this.error.set('');
    try { await operacion(); await this.cargar(); } catch (e: unknown) { this.error.set((e as Error).message); } finally { this.guardando.set(false); }
  }

  cumplimiento(p: PlanAtencion, actividad: ActividadPlan): { registros: number; tareas: number; tareasCompletadas: number; etiqueta: string } {
    const registros = this.cuidados().filter((c) => c.planId === p.id && c.planActividadId === actividad.id).length;
    const tareas = this.agenda().filter((a) => a.origenPlanId === p.id && a.planActividadId === actividad.id);
    const tareasCompletadas = tareas.filter((a) => a.estadoAlerta === 'Completada').length;
    const etiqueta = registros > 0 || tareasCompletadas > 0 ? 'Con registro' : tareas.length > 0 ? 'Programada' : 'Sin registro';
    return { registros, tareas: tareas.length, tareasCompletadas, etiqueta };
  }

  cumplimientoGeneral(p: PlanAtencion): string {
    const total = p.actividades.filter((a) => a.activa).length;
    if (!total) return 'Sin actividades';
    const con = p.actividades.filter((a) => a.activa && this.cumplimiento(p, a).registros + this.cumplimiento(p, a).tareasCompletadas > 0).length;
    return `${con}/${total} con registro`;
  }
}
