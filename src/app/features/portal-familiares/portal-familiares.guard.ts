import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, map, switchMap, catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PortalFamiliaresService } from './portal-familiares.service';

/** Portal externo: solo rol Familiar, sesión activa y módulo habilitado por la institución. */
export const portalFamiliaresGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const portal = inject(PortalFamiliaresService);
  const router = inject(Router);

  return from(auth.sesionLista).pipe(
    switchMap(() => {
      if (!auth.isLoggedIn()) return of(router.createUrlTree(['/login']));
      if (auth.usuario()?.rol !== 'Familiar') return of(router.createUrlTree(['/dashboard']));
      return from(portal.estaHabilitado()).pipe(
        map((habilitado) => habilitado ? true : router.createUrlTree(['/login'])),
        catchError(() => of(router.createUrlTree(['/login']))),
      );
    }),
  );
};
