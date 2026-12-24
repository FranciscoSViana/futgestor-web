import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { EventAgendaItem } from '../../../../core/models/event-agenda';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { EventAgendaPage } from './event-agenda';

const URL = '/api/v1/g/tqfc/events/agenda';
const ITEMS: EventAgendaItem[] = [
    {
        id: 'e1', type: 'BARBECUE', title: 'Churrasco de fim de ano', date: '2027-01-23', location: 'Sede',
        notes: 'Levar a bebida', participantCount: 12, participating: true,
    },
    {
        id: 'e2', type: 'MATCH', title: 'Amistoso', date: '2027-02-01', location: null, notes: null,
        participantCount: 1, participating: false,
    },
];

describe('EventAgendaPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [EventAgendaPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(false) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(EventAgendaPage);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    afterEach(() => http.verify());

    it('lista os próximos eventos, sem custo, marcando onde a pessoa está', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush(ITEMS);
        fixture.detectChanges();

        expect(el.textContent).toContain('Churrasco de fim de ano');
        expect(el.textContent).toContain('Sede');
        expect(el.textContent).toContain('12 confirmados');
        expect(el.textContent).toContain('1 confirmado');
        expect(el.textContent).toContain('Levar a bebida');
        expect(el.textContent).not.toContain('R$');
        expect(el.querySelectorAll('[data-role="MANAGER"]').length).toBe(1);
    });

    it('mostra o aviso quando não há eventos', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush([]);
        fixture.detectChanges();
        expect(el.textContent).toContain('Nenhum evento marcado');
    });

    it('mostra o erro e permite tentar de novo', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush({ detail: 'Falha' }, { status: 500, statusText: 'Server Error' });
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')).not.toBeNull();

        el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
        http.expectOne(URL).flush(ITEMS);
        fixture.detectChanges();
        expect(el.textContent).toContain('Amistoso');
    });
});
