import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { BrandingService } from '../../core/services/branding.service';
import { ConfiguracionService } from '../../core/services/configuracion.service';
import { ThemeService, Tema } from '../../core/services/theme.service';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.css',
})
export class Configuracion implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly configService = inject(ConfiguracionService);
  private readonly branding = inject(BrandingService);
  private readonly themeService = inject(ThemeService);

  form!: FormGroup;
  cargando = signal(true);
  guardando = signal(false);
  subiendoLogo = signal(false);
  mensaje = signal('');
  error = signal('');
  previsualizacion = signal(this.branding.urlLogo);

  readonly puedeEditar = computed(() => this.auth.usuario()?.rol === 'Administrador');
  readonly tema = this.themeService.tema;

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      subtitulo: [''],
      telefono: [''],
      email: ['', Validators.email],
      direccion: [''],
      logoUrl: [''],
      logoPath: [''],
    });

    this.configService.obtener()
      .then((config) => {
        this.form.patchValue(config);
        this.previsualizacion.set(config.logoUrl || this.branding.urlLogo);
      })
      .catch((e: Error) => this.error.set(e.message))
      .finally(() => this.cargando.set(false));
  }

  get f() { return this.form.controls; }

  async subirLogo(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo) return;

    this.error.set('');
    this.mensaje.set('');
    this.subiendoLogo.set(true);
    try {
      const { logoUrl, logoPath } = await this.configService.subirLogo(archivo);
      this.form.patchValue({ logoUrl, logoPath });
      this.previsualizacion.set(logoUrl);
      this.mensaje.set('Logo cargado. Recordá guardar la configuración.');
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.subiendoLogo.set(false);
      input.value = '';
    }
  }

  usarLogoLocal(): void {
    this.form.patchValue({ logoUrl: '', logoPath: '' });
    this.previsualizacion.set(this.branding.urlLogo);
    this.mensaje.set('Se usará el logo por defecto. Recordá guardar la configuración.');
  }

  guardar(): void {
    this.mensaje.set('');
    this.error.set('');
    if (!this.puedeEditar()) {
      this.error.set('Solo un Administrador puede guardar los datos de la residencia.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.configService.guardar(this.form.value)
      .then(() => {
        this.mensaje.set('Configuración guardada.');
        this.branding.aplicar(this.form.value);
      })
      .catch((e: Error) => this.error.set(e.message))
      .finally(() => this.guardando.set(false));
  }

  cambiarTema(tema: Tema): void {
    this.themeService.establecer(tema);
  }
}
