import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { FeeExemption, FeeExemptionInput } from '../../../core/models/plan';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente de /g/{slug}/fee-exemptions (isenção da mensalidade por membro). */
@Service()
export class ExemptionApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    list(): Observable<FeeExemption[]> {
        return this.http.get<FeeExemption[]>(this.urls.url('fee-exemptions'));
    }

    grant(input: FeeExemptionInput): Observable<FeeExemption> {
        return this.http.post<FeeExemption>(this.urls.url('fee-exemptions'), input);
    }

    end(id: string, until: string): Observable<FeeExemption> {
        return this.http.put<FeeExemption>(this.urls.url(`fee-exemptions/${encodeURIComponent(id)}/end`), {
            until,
        });
    }
}
