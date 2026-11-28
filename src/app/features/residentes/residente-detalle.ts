import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { StateView } from '../../shared/components/state-view/state-view';
import { Contacto, DatosContacto, Residente, validarContacto } from './residente.model';
import { ResidentesService } from './residentes.service';

@Component({
  selector: 'app-residente-detalle',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialog, StateView],
  templateUrl: './residente-detalle.html',
  styleUrl: './residente-detalle.css',
})
export class ResidenteDetalle implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(ResidentesService);
  private readonly auth = inject(AuthService);

  readonly residente = signal<Residente | null>(null);
  readonly contactos = signal<Contacto[]>([]);
  readonly cargando = signal(true);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Contacto | null>(null);
  readonly confirmando = signal<Contacto | null>(null);
  readonly puedeEditar = signal(this.auth.tienePermiso('residentes.editar'));

  private residenteId = this.route.snapshot.paramMap.get('id') ?? '';
  form!: FormGroup;

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      vinculo: ['', Validators.required],
      telefono: [''],
      email: [''],
    });
    void this.cargar();
  }

  get f() { return this.form.controls; }

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set('');
    try {
      const [residente, contactos] = await Promise.all([
        this.service.obtener(this.residenteId),
        this.service.listarContactos(this.residenteId),
      ]);
      if (!residente) {
        this.error.set('No se encontró el residente o no pertenece a tu residencia.');
        return;
      }
      this.residente.set(residente);
      this.contactos.set(contactos);
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.editando.set(null);
    this.form.reset();
    this.formularioAbierto.set(true);
  }

  abrirEditar(contacto: Contacto): void {
    this.editando.set(contacto);
    this.form.patchValue(contacto);
    this.formularioAbierto.set(true);
  }

  async guardar(): Promise<void> {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const datos: DatosContacto = this.form.value;
    const errorValidacion = validarContacto(datos);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }

    this.guardando.set(true);
    try {
      const editando = this.editando();
      if (editando) {
        await this.service.actualizarContacto(editando.id, datos);
      } else {
        await this.service.crearContacto(this.residenteId, datos);
      }
      this.formularioAbierto.set(false);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    } finally {
      this.guardando.set(false);
    }
  }

  pedirBorrar(contacto: Contacto): void {
    this.confirmando.set(contacto);
  }

  async confirmarBorrar(): Promise<void> {
    const contacto = this.confirmando();
    if (!contacto) return;

    this.confirmando.set(null);
    this.error.set('');
    try {
      await this.service.eliminarContacto(contacto.id);
      await this.cargar();
    } catch (e: unknown) {
      this.error.set((e as Error).message);
    }
  }
}
