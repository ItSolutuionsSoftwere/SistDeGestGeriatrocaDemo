import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ConfiguracionService } from '../../core/services/configuracion.service';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.css',
})
export class Configuracion implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly configService = inject(ConfiguracionService);

  form!: FormGroup;
  cargando = signal(true);
  guardando = signal(false);
  mensaje = signal('');
  error = signal('');

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      telefono: [''],
      email: ['', Validators.email],
      logoUrl: [''],
    });

    this.configService.obtener()
      .then((config) => this.form.patchValue(config))
      .catch((e: Error) => this.error.set(e.message))
      .finally(() => this.cargando.set(false));
  }

  get f() { return this.form.controls; }

  guardar(): void {
    this.mensaje.set('');
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.configService.guardar(this.form.value)
      .then(() => this.mensaje.set('Configuración guardada.'))
      .catch((e: Error) => this.error.set(e.message))
      .finally(() => this.guardando.set(false));
  }
}
