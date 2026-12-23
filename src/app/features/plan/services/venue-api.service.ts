import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Venue, VenueInput } from '../../../core/models/plan';
import { GroupUrlService } from '../../../core/services/group-url.service';

/** Cliente de /g/{slug}/venues (quadras e valor da locação). */
@Service()
export class VenueApiService {
    private readonly http = inject(HttpClient);
    private readonly urls = inject(GroupUrlService);

    list(): Observable<Venue[]> {
        return this.http.get<Venue[]>(this.urls.url('venues'));
    }

    create(input: VenueInput): Observable<Venue> {
        return this.http.post<Venue>(this.urls.url('venues'), input);
    }

    rename(id: string, name: string): Observable<Venue> {
        return this.http.put<Venue>(this.urls.url(`venues/${encodeURIComponent(id)}`), { name });
    }

    changeRent(id: string, effectiveFrom: string, monthlyRent: number): Observable<Venue> {
        return this.http.put<Venue>(this.urls.url(`venues/${encodeURIComponent(id)}/rent`), {
            effectiveFrom,
            monthlyRent,
        });
    }

    changeStatus(id: string, action: 'DEACTIVATE' | 'REACTIVATE'): Observable<Venue> {
        return this.http.post<Venue>(this.urls.url(`venues/${encodeURIComponent(id)}/status`), { action });
    }
}
