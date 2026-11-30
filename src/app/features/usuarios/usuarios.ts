import { Component, OnInit, inject, computed, input, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { TODOS, Permiso } from '../../core/permissions/permisos';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { SearchField } from '../../shared/components/search-field/search-field';
import { StateView } from '../../shared/components/state-view/state-view';
import { ROLES, UsuarioDoc } from './usuario.model';
import { UsuariosService } from './usuarios.service';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [ReactiveFormsModule, ConfirmDialog, SearchField, StateView],
  templateUrl: './usuarios.html',
  styleUrl: './usuarios.css',
})
export class Usuarios implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(UsuariosService);
  private readonly auth = inject(AuthService);

  readonly incrustado = input(false);
  readonly roles = ROLES;
  readonly usuarios = signal<UsuarioDoc[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly filtro = signal('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<UsuarioDoc | null>(null);
  readonly confirmando = signal<UsuarioDoc | null>(null);
  readonly confirmandoEliminacion = signal<UsuarioDoc | null>(null);
  readonly puedeEditar = computed(() => this.auth.tienePermiso('usuarios.editar'));

  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    return texto
      ? this.usuarios().filter((u) =>
          u.nombre.toLowerCase().includes(texto) || u.email.toLowerCase().includes(texto) ||
          (u.usuario ?? '').toLowerCase().includes(texto))
      : this.usuarios();
  });

  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      usuario: ['', Validators.required],
      email: ['', [Validators.required, Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      rol: ['Administrativo', Validators.required],
      activo: [true],
      permisos: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.usuarios.set(await this.service.listar());
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset({ rol: 'Administrativo', activo: true, permisos: '' });
    this.f['password'].setValidators([Validators.required, Validators.minLength(8)]);
    this.f['password'].updateValueAndValidity();
    this.f['password'].enable();
    this.formularioAbierto.set(true);
  }

  abrirEditar(usuario: UsuarioDoc): void {
    this.editando.set(usuario);
    this.form.reset({
      nombre: usuario.nombre,
      usuario: usuario.usuario || usuario.email.split('@')[0],
      email: usuario.email,
      rol: usuario.rol,
      activo: usuario.activo,
      permisos: (usuario.permisos ?? []).join(', '),
    });
    this.f['password'].clearValidators();
    this.f['password'].setValue('');
    this.f['password'].updateValueAndValidity();
    this.f['password'].enable();
    this.formularioAbierto.set(true);
  }

  cerrarFormulario(): void {
    this.formularioAbierto.set(false);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    const permisos = this.permisosDelFormulario();
    const editando = this.editando();

    try {
      if (editando) {
        await this.service.actualizar(editando.uid, {
          nombre: this.f['nombre'].value.trim(),
          usuario: this.f['usuario'].value.trim(),
          email: this.f['email'].value.trim(),
          password: this.f['password'].value.trim(),
          rol: this.f['rol'].value,
          activo: this.f['activo'].value,
          permisos,
        });
      } else {
        await this.service.crear({
          nombre: this.f['nombre'].value.trim(),
          usuario: this.f['usuario'].value.trim(),
          email: this.f['email'].value.trim(),
          password: this.f['password'].value,
          rol: this.f['rol'].value,
          permisos,
        });
      }
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirCambioEstado(usuario: UsuarioDoc): void {
    this.confirmando.set(usuario);
  }

  async confirmarCambioEstado(): Promise<void> {
    const usuario = this.confirmando();
    if (!usuario) return;

    this.confirmando.set(null);
    this.error.set('');
    try {
      await this.service.actualizar(usuario.uid, {
        nombre: usuario.nombre,
        usuario: usuario.usuario || usuario.email.split('@')[0],
        email: usuario.email,
        rol: usuario.rol,
        activo: !usuario.activo,
        permisos: usuario.permisos ?? [],
      });
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  pedirEliminar(usuario: UsuarioDoc): void {
    this.confirmandoEliminacion.set(usuario);
  }

  async confirmarEliminacion(): Promise<void> {
    const usuario = this.confirmandoEliminacion();
    if (!usuario) return;
    this.confirmandoEliminacion.set(null);
    this.error.set('');
    try {
      await this.service.eliminar(usuario.uid);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }

  private permisosDelFormulario(): Permiso[] {
    const valor = String(this.f['permisos'].value ?? '');
    return valor
      .split(',')
      .map((p) => p.trim())
      .filter((p): p is Permiso => TODOS.includes(p as Permiso));
  }
}
