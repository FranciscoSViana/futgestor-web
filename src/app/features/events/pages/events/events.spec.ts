import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { EventForm } from '../../components/event-form/event-form';
import { EventsPage } from './events';

const URL = '/api/v1/g/tqfc/events';
const ITEMS = [
    { id: 'e1', type: 'MATCH', title: 'Amistoso', date: '2026-11-01', totalCost: 0, participantCount: 1 },
    { id: 'e2', type: 'BARBECUE', title: 'Churrasco', date: '2026-12-20', totalCost: 500, participantCount: 12 },
];

describe('EventsPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [EventsPage, EventForm],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(EventsPage);
        fixture.detectChanges();
        http.expectOne(URL).flush(ITEMS);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    afterEach(() => http.verify());

    it('lists events newest first with type, participants and cost', () => {
        const { el } = setup();
        const items = Array.from(el.querySelectorAll('.item'));
        expect(items.length).toBe(2);
        expect(items[0].textContent).toContain('Churrasco');
        expect(items[0].textContent).toContain('12 participantes');
        expect(items[0].textContent).toContain('500,00');
        expect(items[1].textContent).toContain('1 participante');
        expect(items[1].textContent).toContain('sem custo informado');
    });

    it('creates an event and goes to its page', () => {
        const { fixture, el } = setup();
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === 'Novo evento')!.click();
        fixture.detectChanges();
        const title = el.querySelector<HTMLInputElement>('#ev-titulo')!;
        title.value = 'Confraternização';
        title.dispatchEvent(new Event('input'));
        el.querySelector<HTMLFormElement>('app-event-form form')!.dispatchEvent(new Event('submit'));
        const req = http.expectOne(URL);
        expect(req.request.method).toBe('POST');
        expect(req.request.body.title).toBe('Confraternização');
        req.flush({ id: 'e3', type: 'BARBECUE', title: 'Confraternização', date: '2026-12-22', location: null, notes: null, totalCost: 0, participants: [] });
        expect(navigate.mock.calls[0][0]).toEqual(['e3']);
    });

    it('shows the server message when creating fails', () => {
        const { fixture, el } = setup();
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === 'Novo evento')!.click();
        fixture.detectChanges();
        const title = el.querySelector<HTMLInputElement>('#ev-titulo')!;
        title.value = 'Racha';
        title.dispatchEvent(new Event('input'));
        el.querySelector<HTMLFormElement>('app-event-form form')!.dispatchEvent(new Event('submit'));
        http.expectOne(URL).flush({ detail: 'Tipo de evento inválido.' }, { status: 422, statusText: 'Unprocessable' });
        fixture.detectChanges();
        expect(el.querySelector('.form-error')?.textContent).toContain('Tipo de evento inválido.');
    });
});
