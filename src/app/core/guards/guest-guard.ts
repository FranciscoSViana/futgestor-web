import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Para telas de visitante (login): quem já está logado é mandado para o início. */
export const guestGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService)
    .restore()
    .pipe(map((authenticated) => (authenticated ? router.createUrlTree(['/']) : true)));
};
