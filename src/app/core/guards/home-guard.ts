import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AppConfigService } from '../config/app-config.service';
import { AuthService } from '../services/auth.service';

/**
 * Porta de entrada ("/"): decide para onde a pessoa vai.
 * Sem sessão, login. Com mais de um grupo, o seletor. Com um grupo, direto nele.
 * Se o back ainda não informar o slug dos grupos, cai no grupo padrão da configuração.
 */
export const homeGuard: CanActivateFn = () => {
  const router = inject(Router);
  const config = inject(AppConfigService);
  const auth = inject(AuthService);

  return auth.restore().pipe(
    map((authenticated) => {
      if (!authenticated) {
        return router.createUrlTree(['/login']);
      }
      const groups = (auth.user()?.memberships ?? []).filter((membership) => !!membership.groupSlug);
      if (groups.length > 1) {
        return router.createUrlTree(['/grupos']);
      }
      return router.createUrlTree(['/g', groups[0]?.groupSlug ?? config.defaultGroupSlug]);
    }),
  );
};
