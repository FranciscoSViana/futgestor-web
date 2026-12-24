import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { AppConfigService } from '../../../core/config/app-config.service';
import { CollectionConsent, GroupRole, Member, MemberInput, MemberRole, MemberStatusAction } from '../../../core/models/member';
import { GroupSessionService } from '../../../core/services/group-session.service';

/** Cliente de /api/v1/g/{slug}/members. O grupo vem do vínculo já carregado pelo groupGuard. */
@Service()
export class MemberApiService {
    private readonly http = inject(HttpClient);
    private readonly config = inject(AppConfigService);
    private readonly groupSession = inject(GroupSessionService);

    list(): Observable<Member[]> {
        return this.http.get<Member[]>(this.baseUrl());
    }

    get(id: string): Observable<Member> {
        return this.http.get<Member>(`${this.baseUrl()}/${encodeURIComponent(id)}`);
    }

    register(input: MemberInput): Observable<Member> {
        return this.http.post<Member>(this.baseUrl(), input);
    }

    update(id: string, input: MemberInput): Observable<Member> {
        return this.http.put<Member>(`${this.baseUrl()}/${encodeURIComponent(id)}`, input);
    }

    changeStatus(id: string, action: MemberStatusAction): Observable<Member> {
        return this.http.post<Member>(`${this.baseUrl()}/${encodeURIComponent(id)}/status`, { action });
    }

    /** O gestor liga a própria conta ao cadastro {@code id} (quem também joga). */
    linkMyAccount(id: string): Observable<Member> { // NOVO
        return this.http.post<Member>(`${this.baseUrl()}/${encodeURIComponent(id)}/link-me`, {}); // NOVO
    } // NOVO

    /** Papéis de quem tem conta no grupo. Só o gestor consegue ler. */ // NOVO
    roles(): Observable<MemberRole[]> { // NOVO
        return this.http.get<MemberRole[]>(`${this.baseUrl()}/roles`); // NOVO
    } // NOVO

    /** Promove a gestor ou rebaixa a membro (o back recusa rebaixar o último gestor). */ // NOVO
    changeRole(id: string, role: GroupRole): Observable<MemberRole> { // NOVO
        return this.http.put<MemberRole>(`${this.baseUrl()}/${encodeURIComponent(id)}/role`, { role }); // NOVO
    } // NOVO

    /** Quem autorizou ser cobrado pelo WhatsApp (só o gestor lê). Quem não está na lista não autorizou. */ // NOVO
    collectionConsents(): Observable<CollectionConsent[]> { // NOVO
        return this.http.get<CollectionConsent[]>(`${this.baseUrl()}/collection-consents`); // NOVO
    } // NOVO

    /** Registra a autorização (o back exige telefone cadastrado para autorizar). */ // NOVO
    setCollectionConsent(id: string, whatsapp: boolean): Observable<CollectionConsent> { // NOVO
        return this.http.put<CollectionConsent>(`${this.baseUrl()}/${encodeURIComponent(id)}/collection-consent`, { whatsapp }); // NOVO
    } // NOVO

    private baseUrl(): string {
        const slug = this.groupSession.current()?.groupSlug;
        if (!slug) {
            throw new Error('Grupo não carregado.');
        }
        return `${this.config.apiBaseUrl}/g/${encodeURIComponent(slug)}/members`;
    }
}
