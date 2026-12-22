import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';
import { AppConfigService } from '../config/app-config.service';
import { GroupSession } from '../models/group-session';

@Service()
export class GroupSessionService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly state = signal<GroupSession | null>(null);

    readonly current = this.state.asReadonly();
    readonly isManager = computed(() => this.state()?.role === 'MANAGER');

    /** Devolve o vínculo com o grupo, ou null se o grupo não existe ou o usuário não tem acesso. */
    load(slug: string): Observable<GroupSession | null> {
        const cached = this.state();
        if (cached?.groupSlug === slug) {
            return of(cached);
        }
        return this.http
            .get<GroupSession>(`${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/me`)
            .pipe(
                tap((session) => this.state.set(session)),
                catchError(() => {
                    this.state.set(null);
                    return of(null);
                }),
            );
    }

    clear(): void {
        this.state.set(null);
    }
}
