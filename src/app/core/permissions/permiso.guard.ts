import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Permiso } from './permisos';

export const permisoGuard = (permiso: Permiso): CanActivateFn => () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return from(authService.sesionLista).pipe(
    map(() => authService.tienePermiso(permiso)
      ? true
      : router.createUrlTree(['/dashboard']))
  );
};
