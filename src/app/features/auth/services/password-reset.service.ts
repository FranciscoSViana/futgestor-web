import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';

/** Endpoints públicos (sem CSRF) da recuperação de senha. Ambos respondem sem corpo. */
@Service()
export class PasswordResetService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);

    /** 202 sempre, exista o e-mail ou não. */
    request(email: string): Observable<void> {
        return this.http.post<void>(`${this.config.apiBaseUrl}/public/password-reset/request`, { email });
    }

    /** 204 quando a senha foi trocada. */
    confirm(token: string, password: string): Observable<void> {
        return this.http.post<void>(`${this.config.apiBaseUrl}/public/password-reset/confirm`, {
            token,
            password,
        });
    }
}
