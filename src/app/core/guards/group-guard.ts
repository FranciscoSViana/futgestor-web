import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { GroupSessionService } from '../services/group-session.service';

/** Confere no servidor se o usuário tem vínculo ativo com o grupo da URL (/g/:slug). */
export const groupGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const slug = route.paramMap.get('slug') ?? '';
  return inject(GroupSessionService)
    .load(slug)
    .pipe(
      map((session) =>
        session ? true : router.createUrlTree(['/sem-acesso'], { queryParams: { grupo: slug } }),
      ),
    );
};
