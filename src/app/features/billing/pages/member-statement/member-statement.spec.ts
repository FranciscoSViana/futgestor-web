import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MemberStatementPage } from './member-statement';

const BASE = '/api/v1/g/tqfc';
const STATEMENT = {
    memberId: 'm1', totalCharged: 100, totalPaid: 40, totalOutstanding: 60, creditBalance: 5,
    charges: [{ id: 'c1', month: '2026-12', dueDate: '2026-12-10', total: 100, paidAmount: 40, outstanding: 60, status: 'PARTIALLY_PAID', adjustment: false }],
    entries: [
        { id: 'e1', kind: 'PAYMENT', amount: 40, signedAmount: 40, occurredOn: '2026-12-05', method: 'PIX', note: 'Pix da Ana', chargeId: 'c1', reversesEntryId: null },
        { id: 'e2', kind: 'PAYMENT', amount: 20, signedAmount: 20, occurredOn: '2026-12-06', method: 'CASH', note: null, chargeId: 'c1', reversesEntryId: null },
        { id: 'e3', kind: 'REVERSAL', amount: 20, signedAmount: -20, occurredOn: '2026-12-07', method: null, note: 'Erro', chargeId: 'c1', reversesEntryId: 'e2' },
    ],
};

describe('MemberStatementPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [MemberStatementPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { paramMap: new Map([['memberId', 'm1']]) } } },
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(MemberStatementPage);
        fixture.detectChanges();
        http.expectOne(`${BASE}/members/m1`).flush({ id: 'm1', fullName: 'Ana Souza' });
        http.expectOne(`${BASE}/billing/members/m1/statement`).flush(STATEMENT);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, selector: string, value: string) => {
        const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
        input.value = value;
        input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    };
    const submit = (el: HTMLElement, selector: string) =>
        el.querySelector<HTMLFormElement>(selector)!.dispatchEvent(new Event('submit'));

    afterEach(() => http.verify());

    it('shows totals, charges and entries, with the reversal shown as negative', () => {
        const { el } = setup();
        expect(el.querySelector('h1')?.textContent).toContain('Ana Souza');
        const summary = el.querySelector('.summary')!.textContent!;
        expect(summary).toContain('100,00');
        expect(summary).toContain('5,00');
        expect(el.textContent).toContain('Pago em parte');
        expect(el.textContent).toContain('Estorno');
        expect(el.textContent).toMatch(/-\s?R\$\s?20,00/);
    });

    it('offers "Estornar" only for payments that were not reversed yet', () => {
        const { el } = setup();
        const buttons = Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.trim() === 'Estornar');
        expect(buttons.length).toBe(1); // e1; e2 já foi estornado; e3 é estorno
    });

    it('reverses a payment with an optional note and reloads', () => {
        const { fixture, el } = setup();
        Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Estornar')!.click();
        fixture.detectChanges();
        type(el, '#est-obs-e1', ' Lançado na pessoa errada ');
        submit(el, 'form.panel');
        const req = http.expectOne(`${BASE}/billing/ledger-entries/e1/reversal`);
        expect(req.request.body).toEqual({ occurredOn: null, note: 'Lançado na pessoa errada' });
        req.flush({});
        http.expectOne(`${BASE}/billing/members/m1/statement`).flush(STATEMENT);
        fixture.detectChanges();
        expect(el.textContent).toContain('Lançamento estornado');
    });

    it('records a loose credit without a charge', () => {
        const { fixture, el } = setup();
        type(el, '#cr-valor', '25');
        type(el, '#cr-forma', 'TRANSFER');
        submit(el, 'form.card.block');
        const req = http.expectOne(`${BASE}/billing/payments`);
        expect(req.request.body).toMatchObject({ memberId: 'm1', chargeId: null, amount: 25, method: 'TRANSFER', note: null });
        req.flush({ memberId: 'm1', chargeId: null, appliedToCharge: 0, addedToCredit: 25, chargeStatus: null, chargeOutstanding: null });
        http.expectOne(`${BASE}/billing/members/m1/statement`).flush(STATEMENT);
        fixture.detectChanges();
        expect(el.textContent).toContain('Crédito de');
    });

    it('only accepts an opening balance cutoff on day 1 of a month', () => {
        const { fixture, el } = setup();
        const forms = el.querySelectorAll<HTMLFormElement>('form.card.block');
        type(el, '#si-valor', '80');
        type(el, '#si-corte', '2026-01-15');
        forms[1].dispatchEvent(new Event('submit'));
        fixture.detectChanges();
        expect(el.querySelector('.alert')?.textContent).toContain('dia 1');

        type(el, '#si-corte', '2026-01-01');
        forms[1].dispatchEvent(new Event('submit'));
        const req = http.expectOne(`${BASE}/billing/opening-balances`);
        expect(req.request.body).toEqual({ memberId: 'm1', type: 'DEBT', amount: 80, cutoffDate: '2026-01-01', note: null });
        req.flush({});
        http.expectOne(`${BASE}/billing/members/m1/statement`).flush(STATEMENT);
    });

    it('shows the server message when the back refuses', () => {
        const { fixture, el } = setup();
        type(el, '#cr-valor', '25');
        submit(el, 'form.card.block');
        http.expectOne(`${BASE}/billing/payments`).flush({ detail: 'Mês fechado.' }, { status: 422, statusText: 'Unprocessable' });
        fixture.detectChanges();
        expect(el.querySelector('.alert')?.textContent).toContain('Mês fechado.');
    });

    it('exports the statement as PDF using the member id', () => { // NOVO
        const { fixture, el } = setup();
        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined });
        const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === 'Exportar PDF')!.click();
        const req = http.expectOne((r) => r.url === `${BASE}/billing/members/m1/statement/export`);
        expect(req.request.params.get('format')).toBe('pdf');
        req.flush(new Blob(['%PDF']), { headers: { 'Content-Disposition': 'attachment; filename="extrato-ana.pdf"' } });
        fixture.detectChanges();
        expect(anchor).toHaveBeenCalledOnce();
        anchor.mockRestore();
    });
});
