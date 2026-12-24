import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AnonymizeResult, MemberPersonalData, PrivacyAuditEntry } from '../../../core/models/member-privacy';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente da privacidade dos membros (LGPD). Só gestor; o back confere. */
@Service()
export class MemberPrivacyApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    personalData(memberId: string): Observable<MemberPersonalData> {
        return this.http.get<MemberPersonalData>(this.urls.url(`members/${encodeURIComponent(memberId)}/personal-data`));
    }

    anonymize(memberId: string, confirmName: string): Observable<AnonymizeResult> {
        return this.http.post<AnonymizeResult>(this.urls.url(`members/${encodeURIComponent(memberId)}/anonymize`), {
            confirmName,
        });
    }

    audit(): Observable<PrivacyAuditEntry[]> {
        return this.http.get<PrivacyAuditEntry[]>(this.urls.url('members/privacy-audit'));
    }
}
