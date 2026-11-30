import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { StateView } from '../../shared/components/state-view/state-view';
import { ResidentesService } from '../residentes/residentes.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { UsuarioDoc } from '../usuarios/usuario.model';
import { PERMISOS_FAMILIAR, AutorizacionFamiliar, PermisoFamiliar } from './portal-familiar.model';
import { PortalFamiliaresService } from './portal-familiares.service';

@Component({
  selector: 'app-autorizaciones-familiares',
  standalone: true,
  imports: [ReactiveFormsModule, StateView],
  template: `
    <h1 class="titulo">Autorizaciones de familiares</h1>
    <p class="subtitulo">El portal es opcional y la institución puede desactivarlo. Cada familiar accede solo a los residentes para los que tenga autorización activa.</p>

    <form class="panel" [formGroup]="form" (ngSubmit)="guardar()">
      <div class="campos">
        <label>Residente
          <select formControlName="residenteId"><option value="">Seleccionar…</option>
            @for (r of residentes(); track r.id) { <option [value]="r.id">{{ r.nombre }}</option> }
          </select>
        </label>
        <label>Familiar (usuario con rol Familiar)
          <select formControlName="familiarUid"><option value="">Seleccionar…</option>
            @for (u of familiares(); track u.uid) { <option [value]="u.uid">{{ u.nombre }} · {{ u.email }}</option> }
          </select>
        </label>
        <label class="ancho">Permisos
          <select formControlName="permisos" multiple size="6">
            @for (p of permisosFamiliar; track p.value) { <option [value]="p.value">{{ p.label }}</option> }
          </select>
        </label>
      </div>
      <p class="ayuda">Sin autorización explícita no se muestran datos clínicos ni privados. “Información clínica autorizada” y “Datos privados autorizados” requieren marcado expreso.</p>
      <div class="acciones"><button type="submit" class="primario" [disabled]="guardando()">Otorgar / actualizar</button></div>
    </form>

    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

    <div class="tabla">
      <app-state-view [cargando]="cargando()" [error]="''" [vacio]="autorizaciones().length === 0"></app-state-view>
      @if (!cargando() && autorizaciones().length > 0) {
        <table>
          <thead><tr><th>Residente</th><th>Familiar</th><th>Permisos</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            @for (a of autorizaciones(); track a.id) {
              <tr><td>{{ a.residenteNombre }}</td><td>{{ a.familiarNombre }}<small>{{ a.familiarEmail }}</small></td>
                <td>{{ a.permisos.join(', ') }}</td><td>{{ a.estado }}</td>
                <td>@if (a.estado !== 'Revocada') { <button type="button" (click)="revocar(a)">Revocar acceso</button> }</td></tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: [`
    .titulo{font-size:26px;margin:0 0 6px;color:var(--primario-oscuro)}.subtitulo{margin:0 0 14px;font-size:12px;color:var(--texto-suave)}
    .panel{background:var(--superficie);border:1px solid var(--borde);border-radius:12px;padding:16px;margin-bottom:14px}
    .campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px}
    label{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:500}.label.ancho,.ancho{grid-column:1/-1}
    input,select{padding:7px 9px;border:1px solid var(--borde-control);border-radius:8px;font:inherit;font-size:12px}
    .acciones{margin-top:10px}.primario{background:var(--accion-relleno);color:#fff;border:0;border-radius:8px;padding:8px 12px}
    .ayuda,.error{font-size:11px;margin:8px 0}.error{color:#b03a2e}.tabla{overflow-x:auto}
    table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:8px;border-bottom:1px solid var(--borde-suave);text-align:left}
    th{background:var(--primario-claro);font-size:10px;text-transform:uppercase}td small{display:block;color:var(--texto-muy-suave)}
  `],
})
export class AutorizacionesFamiliares implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(PortalFamiliaresService);
  private readonly residentesService = inject(ResidentesService);
  private readonly usuariosService = inject(UsuariosService);

  readonly permisosFamiliar = PERMISOS_FAMILIAR;
  readonly residentes = signal<{ id: string; nombre: string }[]>([]);
  readonly usuarios = signal<UsuarioDoc[]>([]);
  readonly autorizaciones = signal<AutorizacionFamiliar[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly familiares = computed(() => this.usuarios().filter((u) => u.rol === 'Familiar' && u.activo));

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      residenteId: ['', Validators.required],
      familiarUid: ['', Validators.required],
      permisos: [[]],
    });
    void this.cargar();
  }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      const [residentes, usuarios, autorizaciones] = await Promise.all([
        this.service.residentesParaAutorizar(),
        this.usuariosService.listar(),
        this.service.listarAutorizaciones(),
      ]);
      this.residentes.set(residentes);
      this.usuarios.set(usuarios);
      this.autorizaciones.set(autorizaciones);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  async guardar(): Promise<void> {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.value;
    const residenteId = v['residenteId'];
    const residenteNombre = this.residentes().find((r) => r.id === residenteId)?.nombre ?? '';
    const familiar = this.familiares().find((u) => u.uid === v['familiarUid']);
    const permisos = (Array.isArray(v['permisos']) ? v['permisos'] : []) as PermisoFamiliar[];
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.service.otorgarAutorizacion({
        residenteId, residenteNombre,
        familiarUid: v['familiarUid'],
        familiarNombre: familiar?.nombre ?? '',
        familiarEmail: familiar?.email ?? '',
        permisos,
      });
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  async revocar(autorizacion: AutorizacionFamiliar): Promise<void> {
    this.guardando.set(true);
    this.error.set('');
    try {
      await this.service.revocarAutorizacion(autorizacion.id, 'Revocado por la institución.');
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }
}
