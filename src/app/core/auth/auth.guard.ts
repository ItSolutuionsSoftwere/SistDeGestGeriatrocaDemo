import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return from(authService.sesionLista).pipe(
    map(() => authService.isLoggedIn() ? true : router.createUrlTree(['/login']))
  );
};
