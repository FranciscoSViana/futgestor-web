import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';

/** POST /api/v1/public/invitations/accept (público, sem CSRF). Responde 204. */
@Service()
export class InvitationAcceptService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);

    accept(token: string, password: string): Observable<void> {
        return this.http.post<void>(`${this.config.apiBaseUrl}/public/invitations/accept`, {
            token,
            password,
        });
    }
}
