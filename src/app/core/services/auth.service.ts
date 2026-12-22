import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap } from 'rxjs';
import { AppConfigService } from '../config/app-config.service';
import { CurrentUser } from '../models/current-user';
import { GroupSessionService } from './group-session.service';

/**
 * Sessão por cookie (HttpOnly) mantida pelo servidor. O front guarda só o usuário em memória;
 * nenhum token ou senha é armazenado no navegador.
 */
@Service()
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);
    private readonly state = signal<CurrentUser | null>(null);

    readonly user = this.state.asReadonly();
    readonly isAuthenticated = computed(() => this.state() !== null);

    login(email: string, password: string): Observable<CurrentUser> {
        return this.http
            .post<CurrentUser>(`${this.config.apiBaseUrl}/auth/login`, { email, password })
            .pipe(
                tap((user) => {
                    this.groupSession.clear();
                    this.state.set(user);
                }),
            );
    }

    /** Confere se já existe sessão no servidor (ex.: depois de recarregar a página). */
    restore(): Observable<boolean> {
        if (this.state()) {
            return of(true);
        }
        return this.http.get<CurrentUser>(`${this.config.apiBaseUrl}/auth/me`).pipe(
            tap((user) => this.state.set(user)),
            map(() => true),
            catchError(() => of(false)),
        );
    }

    logout(): Observable<void> {
        return this.http
            .post<void>(`${this.config.apiBaseUrl}/auth/logout`, null)
            .pipe(finalize(() => this.clear()));
    }

    clear(): void {
        this.state.set(null);
        this.groupSession.clear();
    }
}
