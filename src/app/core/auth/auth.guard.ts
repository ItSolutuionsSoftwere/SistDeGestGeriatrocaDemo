import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return from(authService.sesionLista).pipe(
    map(() => {
      if (!authService.isLoggedIn()) return router.createUrlTree(['/login']);
      // Los familiares no entran al panel administrativo; van al portal independiente.
      if (authService.usuario()?.rol === 'Familiar') return router.createUrlTree(['/portal-familiares']);
      return true;
    })
  );
};
