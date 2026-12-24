import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router'; // NOVO
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { EventForm } from '../../components/event-form/event-form';
import { EventDetailPage } from './event-detail';

const BASE = '/api/v1/g/tqfc';
const MEMBERS = [
    { id: 'm1', fullName: 'Carlos Silva', phone: null, position: 'OUTFIELD', joinedOn: '2020-01-01', notes: null, status: 'ACTIVE', hasLogin: false },
    { id: 'm2', fullName: 'Ana Souza', phone: null, position: 'GOALKEEPER', joinedOn: '2020-01-01', notes: null, status: 'ACTIVE', hasLogin: false },
    { id: 'm3', fullName: 'Zeca Antigo', phone: null, position: 'OUTFIELD', joinedOn: '2010-01-01', notes: null, status: 'INACTIVE', hasLogin: false },
];
const EVENT = {
    id: 'e1', type: 'BARBECUE', title: 'Churrasco', date: '2026-12-20', location: 'Sítio', notes: null, totalCost: 100,
    participants: [{ memberId: 'm1', memberName: 'Carlos Silva', weight: 1 }],
};

describe('EventDetailPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [EventDetailPage, EventForm],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['eventId', 'e1']]) } } },
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(EventDetailPage);
        fixture.detectChanges();
        http.expectOne(`${BASE}/events/e1`).flush(EVENT);
        http.expectOne(`${BASE}/members`).flush(MEMBERS);
        fixture.detectChanges();
        const el = fixture.nativeElement as HTMLElement;
        const click = (text: string) => {
            Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim().startsWith(text))!.click();
            fixture.detectChanges();
        };
        return { fixture, el, click };
    }

    afterEach(() => http.verify());

    it('shows event data and lists members, hiding inactive ones who are not participants', () => {
        const { el } = setup();
        expect(el.textContent).toContain('Churrasco');
        expect(el.textContent).toContain('R$');
        const names = Array.from(el.querySelectorAll('.person-check span')).map((s) => s.textContent?.trim());
        expect(names).toEqual(['Ana Souza', 'Carlos Silva']);
        const boxes = el.querySelectorAll<HTMLInputElement>('.person-check input');
        expect(boxes[0].checked).toBe(false);
        expect(boxes[1].checked).toBe(true);
    });

    it('saves the participants with their weights, including a zero weight', () => {
        const { fixture, el, click } = setup();
        click('Marcar todos os ativos');
        const weight = el.querySelector<HTMLInputElement>('#peso-m2')!;
        weight.value = '0';
        weight.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        click('Salvar participantes');
        const req = http.expectOne(`${BASE}/events/e1/participants`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({
            participants: [{ memberId: 'm2', weight: 0 }, { memberId: 'm1', weight: 1 }],
        });
        req.flush({ ...EVENT, participants: [{ memberId: 'm2', memberName: 'Ana Souza', weight: 0 }, { memberId: 'm1', memberName: 'Carlos Silva', weight: 1 }] });
        fixture.detectChanges();
        expect(el.textContent).toContain('Participantes salvos.');
    });

    it('blocks an invalid weight and names the member', () => {
        const { fixture, el, click } = setup();
        const weight = el.querySelector<HTMLInputElement>('#peso-m1')!;
        weight.value = '11';
        weight.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        click('Salvar participantes');
        expect(el.querySelector('.form-error')?.textContent).toContain('Carlos Silva');
    });

    it('only allows the split preview when there is nothing unsaved, then lists the shares', () => {
        const { fixture, el, click } = setup();
        el.querySelector<HTMLInputElement>('.person-check input')!.click();
        fixture.detectChanges();
        expect(el.textContent).toContain('Salve os participantes antes');
        const preview = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === 'Ver rateio')!;
        expect(preview.disabled).toBe(true);
        // volta ao estado salvo: recarrega as linhas desmarcando o que marcou
        el.querySelector<HTMLInputElement>('.person-check input')!.click();
        click('Salvar participantes');
        const save = http.expectOne(`${BASE}/events/e1/participants`);
        save.flush(EVENT);
        fixture.detectChanges();
        click('Ver rateio');
        http.expectOne(`${BASE}/events/e1/split`).flush({
            eventId: 'e1', title: 'Churrasco', date: '2026-12-20', totalCost: 100,
            shares: [{ memberId: 'm1', memberName: 'Carlos Silva', weight: 1, amount: 100 }],
        });
        fixture.detectChanges();
        expect(el.querySelectorAll('.shares li').length).toBe(1);
        expect(el.textContent).toContain('Total rateado');
    });

    it('shows the server reason when the split cannot be calculated', () => {
        const { fixture, el, click } = setup();
        click('Ver rateio');
        http.expectOne(`${BASE}/events/e1/split`).flush(
            { detail: 'Informe o custo total do evento para ratear' }, { status: 422, statusText: 'Unprocessable' });
        fixture.detectChanges();
        expect(el.querySelector('.form-error')?.textContent).toContain('custo total');
    });

    it('asks for confirmation before billing, then reports what was created', () => {
        const { fixture, el, click } = setup();
        click('Ver rateio');
        http.expectOne(`${BASE}/events/e1/split`).flush({
            eventId: 'e1', title: 'Churrasco', date: '2026-12-20', totalCost: 100,
            shares: [{ memberId: 'm1', memberName: 'Carlos Silva', weight: 1, amount: 100 }],
        });
        fixture.detectChanges();
        click('Gerar cobranças');
        expect(el.querySelector('[role="alertdialog"]')).toBeTruthy();
        click('Confirmar geração');
        const req = http.expectOne(`${BASE}/events/e1/charges`);
        expect(req.request.method).toBe('POST');
        req.flush({ chargesCreated: 1, totalCharged: 100 }, { status: 201, statusText: 'Created' });
        fixture.detectChanges();
        expect(el.textContent).toContain('1 cobranças geradas');
        expect(el.textContent).toContain('12/2026');
    });

    it('shows the conflict when the event was already billed', () => {
        const { fixture, el, click } = setup();
        click('Ver rateio');
        http.expectOne(`${BASE}/events/e1/split`).flush({
            eventId: 'e1', title: 'Churrasco', date: '2026-12-20', totalCost: 100,
            shares: [{ memberId: 'm1', memberName: 'Carlos Silva', weight: 1, amount: 100 }],
        });
        fixture.detectChanges();
        click('Gerar cobranças');
        click('Confirmar geração');
        http.expectOne(`${BASE}/events/e1/charges`).flush(
            { detail: 'As cobranças deste evento já foram geradas. Cancele-as para gerar de novo.', code: 'EVENT_ALREADY_BILLED' },
            { status: 409, statusText: 'Conflict' });
        fixture.detectChanges();
        expect(el.querySelector('[role="alertdialog"] .form-error')?.textContent).toContain('já foram geradas');
    });

    it('edits the event data and clears a stale split', () => {
        const { fixture, el, click } = setup();
        click('Editar dados');
        const title = el.querySelector<HTMLInputElement>('#ev-titulo')!;
        title.value = 'Churrasco de fim de ano';
        title.dispatchEvent(new Event('input'));
        el.querySelector<HTMLFormElement>('app-event-form form')!.dispatchEvent(new Event('submit'));
        const req = http.expectOne(`${BASE}/events/e1`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body.totalCost).toBe(100);
        req.flush({ ...EVENT, title: 'Churrasco de fim de ano' });
        fixture.detectChanges();
        expect(el.querySelector('h1')?.textContent).toContain('fim de ano');
        expect(el.querySelector('app-event-form')).toBeNull();
    });

    // NOVO
    it('asks for confirmation before deleting, then goes back to the list', () => {
        const { fixture, el, click } = setup();
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        click('Excluir evento');
        expect(el.querySelector('[role="alertdialog"][aria-label="Confirmar exclusão do evento"]')).toBeTruthy();
        click('Confirmar exclusão');
        const req = http.expectOne(`${BASE}/events/e1`);
        expect(req.request.method).toBe('DELETE');
        req.flush(null, { status: 204, statusText: 'No Content' });
        fixture.detectChanges();
        expect(navigate).toHaveBeenCalledWith(['..'], expect.objectContaining({ relativeTo: expect.anything() }));
    });

    // NOVO
    it('keeps the event and shows the reason when it already has charges', () => {
        const { fixture, el, click } = setup();
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        click('Excluir evento');
        click('Confirmar exclusão');
        http.expectOne(`${BASE}/events/e1`).flush(
            { detail: 'Este evento já gerou cobranças e não pode ser excluído.', code: 'EVENT_HAS_CHARGES' },
            { status: 409, statusText: 'Conflict' });
        fixture.detectChanges();
        expect(el.querySelector('[aria-label="Confirmar exclusão do evento"] .form-error')?.textContent)
            .toContain('já gerou cobranças');
        expect(navigate).not.toHaveBeenCalled();
    });
});
