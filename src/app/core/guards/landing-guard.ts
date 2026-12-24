import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { CanActivateFn, UrlTree } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { homeGuard } from './home-guard';

/**
 * Página de apresentação ("/"): visitante vê a landing; quem já tem sessão segue a regra da porta de entrada
 * (grupo único, seletor de grupos...), a mesma do homeGuard.
 */
export const landingGuard: CanActivateFn = (route, state) => {
  const injector = inject(EnvironmentInjector);
  return inject(AuthService)
    .restore()
    .pipe(
      switchMap((authenticated) =>
        authenticated
          ? (runInInjectionContext(injector, () => homeGuard(route, state)) as Observable<boolean | UrlTree>)
          : of(true),
      ),
    );
};
