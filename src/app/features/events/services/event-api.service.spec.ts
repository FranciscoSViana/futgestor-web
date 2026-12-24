import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { EventApiService } from './event-api.service';

describe('EventApiService', () => {
    let http: HttpTestingController;
    let api: EventApiService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        api = TestBed.inject(EventApiService);
    });

    afterEach(() => http.verify());

    function expectCall(url: string, method: string, body?: unknown) {
        const req = http.expectOne(url);
        expect(req.request.method).toBe(method);
        if (body !== undefined) {
            expect(req.request.body).toEqual(body);
        }
        req.flush({});
    }

    it('reads the list, one event and the split preview', () => {
        api.list().subscribe();
        expectCall('/api/v1/g/tqfc/events', 'GET');
        api.get('e1').subscribe();
        expectCall('/api/v1/g/tqfc/events/e1', 'GET');
        api.split('e1').subscribe();
        expectCall('/api/v1/g/tqfc/events/e1/split', 'GET');
    });

    it('creates, updates, replaces participants and bills', () => {
        const input = { type: 'BARBECUE' as const, title: 'Churrasco', date: '2026-12-20', location: null, notes: null, totalCost: 500 };
        api.create(input).subscribe();
        expectCall('/api/v1/g/tqfc/events', 'POST', input);
        api.update('e1', input).subscribe();
        expectCall('/api/v1/g/tqfc/events/e1', 'PUT', input);
        api.setParticipants('e1', [{ memberId: 'm1', weight: 1 }]).subscribe();
        expectCall('/api/v1/g/tqfc/events/e1/participants', 'PUT', { participants: [{ memberId: 'm1', weight: 1 }] });
        api.bill('e1').subscribe();
        expectCall('/api/v1/g/tqfc/events/e1/charges', 'POST', {});
    });

    // NOVO
    it('deletes an event', () => {
        api.delete('e1').subscribe();
        expectCall('/api/v1/g/tqfc/events/e1', 'DELETE');
    });
});
