import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';
import { FeePolicy, MonthlyFee } from '../../../core/models/plan';
import { GroupSessionService } from '../../../core/services/group-session.service';

/** Cliente de /g/{slug}/monthly-fee e /g/{slug}/fee-policy. Ler: qualquer membro. Escrever: gestor (o back confere). */
@Service()
export class PlanApiService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);

    getMonthlyFee(): Observable<MonthlyFee> {
        return this.http.get<MonthlyFee>(this.url('monthly-fee'));
    }

    /** effectiveFrom nulo = mês atual. O reajuste vale dali para frente. */
    setMonthlyFee(amount: number, effectiveFrom: string | null): Observable<MonthlyFee> {
        return this.http.put<MonthlyFee>(this.url('monthly-fee'), { amount, effectiveFrom });
    }

    getFeePolicy(): Observable<FeePolicy> {
        return this.http.get<FeePolicy>(this.url('fee-policy'));
    }

    updateFeePolicy(policy: FeePolicy): Observable<FeePolicy> {
        return this.http.put<FeePolicy>(this.url('fee-policy'), policy);
    }

    private url(resource: string): string {
        const slug = this.groupSession.current()?.groupSlug;
        if (!slug) {
            throw new Error('Grupo não carregado.');
        }
        return `${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/${resource}`;
    }
}
