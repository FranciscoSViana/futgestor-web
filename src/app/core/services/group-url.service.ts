import { inject, Service } from '@angular/core';
import { AppConfigService } from '../config/app-config.service';
import { GroupSessionService } from './group-session.service';

/** Monta URLs de /api/v1/g/{slug}/... a partir do grupo já carregado pelo groupGuard. */
@Service()
export class GroupUrlService {
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);

    url(resource: string): string {
        const slug = this.groupSession.current()?.groupSlug;
        if (!slug) {
            throw new Error('Grupo não carregado.');
        }
        return `${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/${resource}`;
    }
}
