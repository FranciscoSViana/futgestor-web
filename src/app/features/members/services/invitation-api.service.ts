import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';
import { InvitationIssued, InviteInput } from '../../../core/models/invitation';
import { GroupSessionService } from '../../../core/services/group-session.service';

/** Cliente de POST /api/v1/g/{slug}/invitations (só gestor; o back confere). */
@Service()
export class InvitationApiService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);

    invite(input: InviteInput): Observable<InvitationIssued> {
        const slug = this.groupSession.current()?.groupSlug;
        if (!slug) {
            throw new Error('Grupo não carregado.');
        }
        return this.http.post<InvitationIssued>(
            `${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/invitations`,
            input,
        );
    }
}
