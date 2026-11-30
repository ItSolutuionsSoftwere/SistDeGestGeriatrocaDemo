import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AccesoITService } from '../../core/auth/acceso-it.service';
import { FECHA_VERSION_SISTEMA, VERSION_SISTEMA } from '../../core/version';
import { BrandingService } from '../../core/services/branding.service';
import { ConfiguracionService } from '../../core/services/configuracion.service';
import { esLogoUrlValida, validarLogoUrl } from '../../core/services/logo-url';
import { LicenciaService } from '../../core/licencia/licencia.service';
import { Usuarios } from '../usuarios/usuarios';
import { HorasDesarrollo } from '../control-interno/horas-desarrollo';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [ReactiveFormsModule, Usuarios, HorasDesarrollo],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.css',
})
export class Configuracion implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly configService = inject(ConfiguracionService);
  private readonly licenciaService = inject(LicenciaService);
  private readonly accesoIT = inject(AccesoITService);
  private readonly branding = inject(BrandingService);
  private readonly route = inject(ActivatedRoute);
  form!: FormGroup;
  cargando = signal(true);
  guardando = signal(false);
  subiendoLogo = signal(false);
  mensaje = signal('');
  error = signal('');
  previsualizacion = signal(this.branding.urlLogo);

  readonly licencia = this.licenciaService.licencia;
  readonly licenciaVencida = this.licenciaService.vencida;
  readonly diasLicencia = this.licenciaService.diasRestantes;
  readonly activandoLicencia = signal(false);
  readonly diasDemoNuevos = signal(30);
  readonly versionSistema = VERSION_SISTEMA;
  readonly fechaVersionSistema = FECHA_VERSION_SISTEMA;
  readonly puedeEditar = computed(() => this.auth.usuario()?.rol === 'Administrador');
  readonly puedeVerUsuarios = computed(() => this.auth.tienePermiso('usuarios.ver'));
  readonly puedeVerControlInterno = computed(() => this.auth.esPersonalITs());
  readonly esDesarrollador = computed(() => this.auth.esDesarrollador());
  readonly seccion = signal<'datos' | 'usuarios' | 'control-interno'>('datos');
  readonly nombreResidencia = computed(() => this.branding.datos().nombre);
  readonly razonSocial = computed(() => this.branding.datos().razonSocial);
  readonly sitioWebTexto = computed(() => this.branding.datos().sitioWeb);
  readonly sitioWeb = computed(() => this.branding.urlSitioWeb);
  readonly telefono = computed(() => this.branding.datos().telefono);
  readonly email = computed(() => this.branding.datos().email);
  readonly direccion = computed(() => this.branding.datos().direccion);
  readonly contacto = computed(() => this.branding.datos().contacto);
  readonly nombreCompletoAdministrador = computed(() => this.branding.datos().nombreCompletoAdministrador);

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const seccion = params.get('seccion');
      if (seccion === 'usuarios' && this.puedeVerUsuarios()) this.seccion.set('usuarios');
      else if (seccion === 'control-interno' && this.puedeVerControlInterno()) this.seccion.set('control-interno');
      else this.seccion.set('datos');
    });
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      nombre: ['', Validators.required],
      razonSocial: [''],
      saludoManana: [''],
      saludoTarde: [''],
      saludoNoche: [''],
      nombreSistema: ['', Validators.required],
      subtitulo: [''],
      sitioWeb: ['', Validators.pattern(/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i)],
      telefono: [''],
      email: ['', Validators.email],
      direccion: [''],
      contacto: [''],
      logoUrl: ['', validarLogoUrl],
      logoPath: [''],
      portalFamiliaresHabilitado: [false],
      nombreCompletoAdministrador: [''],
    });

    this.configService.obtener()
      .then((config) => {
        this.form.patchValue(config);
        this.previsualizacion.set(config.logoUrl);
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

  /** Actualiza la vista previa al pegar una URL pública (plan Spark sin Storage). */
  alCambiarLogoUrl(): void {
    const valor = String(this.form.get('logoUrl')?.value ?? '').trim();
    if (this.form.get('logoPath')?.value) {
      // Una URL manual no proviene de Storage: descartamos la ruta anterior.
      this.form.patchValue({ logoPath: '' }, { emitEvent: false });
    }
    if (esLogoUrlValida(valor)) {
      this.previsualizacion.set(valor);
    }
  }

  quitarLogo(): void {
    this.form.patchValue({ logoUrl: '', logoPath: '' });
    this.previsualizacion.set('');
    this.mensaje.set('Se usará la marca por defecto. Recordá guardar la configuración.');
  }

  async crearUsuarioIT(nombre: string, email: string, password: string): Promise<void> {
    this.mensaje.set('');
    this.error.set('');
    try {
      const uid = await this.accesoIT.crearUsuarioIT(nombre, email, password);
      this.mensaje.set(`Usuario IT ${email} creado (${uid}). Usalo para acceder a Control interno.`);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  async activarLicenciaFinal(usuario: string, password: string): Promise<void> {
    this.mensaje.set('');
    this.error.set('');
    this.activandoLicencia.set(true);
    try {
      await this.licenciaService.activarFinal(usuario, password);
      this.mensaje.set('Versión final activada. Los datos de la residencia se conservaron.');
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.activandoLicencia.set(false);
    }
  }

  async renovarDemo(dias: number): Promise<void> {
    this.mensaje.set('');
    this.error.set('');
    try {
      await this.licenciaService.iniciarDemo(dias);
      this.mensaje.set(`Demo configurada por ${dias} días a partir de hoy.`);
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }

  async crearCredencial(usuario: string, password: string, residenciaId: string): Promise<void> {
    this.mensaje.set('');
    this.error.set('');
    try {
      await this.licenciaService.crearCredencial(usuario, password, residenciaId);
      this.mensaje.set(`Credencial ${usuario} creada. Entregala al cliente para activar la versión final.`);
    } catch (e) {
      this.error.set((e as Error).message);
    }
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
}
