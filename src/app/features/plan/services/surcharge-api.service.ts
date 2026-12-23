import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Surcharge, SurchargeInput } from '../../../core/models/plan';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente de /g/{slug}/surcharges. */
@Service()
export class SurchargeApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    list(): Observable<Surcharge[]> {
        return this.http.get<Surcharge[]>(this.urls.url('surcharges'));
    }

    create(input: SurchargeInput): Observable<Surcharge> {
        return this.http.post<Surcharge>(this.urls.url('surcharges'), input);
    }

    adjustAmount(id: string, effectiveFrom: string, amount: number): Observable<Surcharge> {
        return this.http.put<Surcharge>(this.urls.url(`surcharges/${encodeURIComponent(id)}/amount`), {
            effectiveFrom,
            amount,
        });
    }

    deactivate(id: string, fromMonth: string): Observable<Surcharge> {
        return this.http.post<Surcharge>(this.urls.url(`surcharges/${encodeURIComponent(id)}/deactivate`), {
            fromMonth,
        });
    }

    changeExemption(id: string, memberId: string, action: 'EXEMPT' | 'REMOVE'): Observable<Surcharge> {
        return this.http.post<Surcharge>(this.urls.url(`surcharges/${encodeURIComponent(id)}/exemptions`), {
            memberId,
            action,
        });
    }
}
