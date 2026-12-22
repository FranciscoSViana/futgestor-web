import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { GroupSessionService } from '../services/group-session.service';

/**
 * Telas só de gestor. É conveniência de navegação: quem barra de verdade é o back (403).
 * Roda depois do groupGuard, então o vínculo já está carregado.
 */
export const managerGuard: CanActivateFn = () => {
  const session = inject(GroupSessionService);
  if (session.isManager()) {
    return true;
  }
  const slug = session.current()?.groupSlug;
  return inject(Router).createUrlTree(slug ? ['/g', slug, 'members'] : ['/']);
};
