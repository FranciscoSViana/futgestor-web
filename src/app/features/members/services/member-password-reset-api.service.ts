import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';
import { PasswordResetIssued, RecoveryChannel } from '../../../core/models/password-reset';
import { GroupSessionService } from '../../../core/services/group-session.service';

/** Cliente de POST /api/v1/g/{slug}/members/{id}/password-reset (só gestor; o back confere). */
@Service()
export class MemberPasswordResetApiService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);

    issue(memberId: string, channel: RecoveryChannel): Observable<PasswordResetIssued> {
        const slug = this.groupSession.current()?.groupSlug;
        if (!slug) {
            throw new Error('Grupo não carregado.');
        }
        return this.http.post<PasswordResetIssued>(
            `${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/members/${encodeURIComponent(memberId)}/password-reset`,
            { channel },
        );
    }
}
