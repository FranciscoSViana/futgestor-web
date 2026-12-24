import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';

export interface SignupRequest {
  fullName: string;
  email: string;
  password: string;
  groupName: string;
  acceptedTerms: boolean;
}

/** Resposta de POST /public/signups/confirm: o grupo recém-criado. */
export interface SignupConfirmed {
  groupSlug: string;
  groupName: string;
}

/** Endpoints públicos (sem CSRF) do cadastro de gestor. */
@Service()
export class SignupService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(AppConfigService);

  /** 202 sempre, exista o e-mail ou não: a tela não revela se já há conta. */
  request(body: SignupRequest): Observable<void> {
    return this.http.post<void>(`${this.config.apiBaseUrl}/public/signups`, body);
  }

  /** Confirma o e-mail pelo token do link; cria o grupo e a conta de gestor. */
  confirm(token: string): Observable<SignupConfirmed> {
    return this.http.post<SignupConfirmed>(`${this.config.apiBaseUrl}/public/signups/confirm`, { token });
  }
}
