import { Component, OnInit, inject } from '@angular/core';
import { NgIf } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../auth.service';
import { WhatsappIcon } from '../../../shared/components/whatsapp-icon/whatsapp-icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, WhatsappIcon],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  form!: FormGroup;
  showPassword = false;
  loading = false;
  loginError = '';

  modoRecuperacion = false;
  correoRecuperacion = '';
  enviandoRecuperacion = false;
  mensajeRecuperacion = '';
  errorRecuperacion = '';

  ngOnInit(): void {
    this.form = this.fb.group({
      usuario:  ['', Validators.required],
      password: ['', Validators.required],
      recordar: [false],
    });

    void this.authService.sesionLista.then(() => {
      if (this.authService.isLoggedIn()) {
        void this.router.navigate(['/dashboard']);
      }
    });
  }

  get f() { return this.form.controls; }

  onSubmit(): void {
    this.loginError = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.authService.login(this.f['usuario'].value, this.f['password'].value, this.f['recordar'].value)
      .then(() => this.router.navigate(['/dashboard']))
      .catch((error: Error) => { this.loginError = error.message; })
      .finally(() => { this.loading = false; });
  }

  activarRecuperacion(): void {
    this.modoRecuperacion = true;
    this.loginError = '';
    this.mensajeRecuperacion = '';
    this.errorRecuperacion = '';
    this.correoRecuperacion = String(this.f['usuario'].value ?? '').includes('@')
      ? String(this.f['usuario'].value)
      : '';
  }

  volverAlIngreso(): void {
    this.modoRecuperacion = false;
    this.errorRecuperacion = '';
  }

  enviarRecuperacion(): void {
    this.mensajeRecuperacion = '';
    this.errorRecuperacion = '';
    if (!this.correoRecuperacion.trim()) {
      this.errorRecuperacion = 'Ingresá tu correo electrónico.';
      return;
    }

    this.enviandoRecuperacion = true;
    this.authService.recuperarAcceso(this.correoRecuperacion)
      .then(() => { this.mensajeRecuperacion = 'Si el correo está registrado, recibirás las instrucciones.'; })
      .catch((error: Error) => { this.errorRecuperacion = error.message; })
      .finally(() => { this.enviandoRecuperacion = false; });
  }
}
