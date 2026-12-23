import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import {
    BillEventResult,
    EventDetail,
    EventInput,
    EventParticipantInput,
    EventSplit,
    EventSummary,
} from '../../../core/models/event';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente de /g/{slug}/events. Tudo é só do gestor (o back confere). */
@Service()
export class EventApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    list(): Observable<EventSummary[]> {
        return this.http.get<EventSummary[]>(this.urls.url('events'));
    }

    get(id: string): Observable<EventDetail> {
        return this.http.get<EventDetail>(this.urls.url(`events/${encodeURIComponent(id)}`));
    }

    create(input: EventInput): Observable<EventDetail> {
        return this.http.post<EventDetail>(this.urls.url('events'), input);
    }

    update(id: string, input: EventInput): Observable<EventDetail> {
        return this.http.put<EventDetail>(this.urls.url(`events/${encodeURIComponent(id)}`), input);
    }

    /** Substitui a lista inteira de participantes. */
    setParticipants(id: string, participants: EventParticipantInput[]): Observable<EventDetail> {
        return this.http.put<EventDetail>(this.urls.url(`events/${encodeURIComponent(id)}/participants`), {
            participants,
        });
    }

    /** Quanto cada um pagaria; não gera nada. */
    split(id: string): Observable<EventSplit> {
        return this.http.get<EventSplit>(this.urls.url(`events/${encodeURIComponent(id)}/split`));
    }

    /** Gera uma cobrança por participante no mês do evento. */
    bill(id: string): Observable<BillEventResult> {
        return this.http.post<BillEventResult>(this.urls.url(`events/${encodeURIComponent(id)}/charges`), {});
    }
}
