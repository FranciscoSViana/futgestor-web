import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { currentMonth } from '../../../../core/util/validators';
import { SharedModule } from '../../../../shared/shared-module';
import { BillingMonthPage } from './billing-month';

const MONTH = currentMonth();
const BASE = '/api/v1/g/tqfc';

const CHARGES = [
    {
        id: 'c1', memberId: 'm1', month: MONTH, dueDate: `${MONTH}-10`,
        lines: [{ kind: 'MONTHLY_FEE', description: 'Mensalidade', amount: 70 }, { kind: 'SURCHARGE', description: 'Churrasco', amount: 30 }],
        total: 100, paidAmount: 40, outstanding: 60, status: 'PARTIALLY_PAID', adjustsChargeId: null,
    },
    {
        id: 'c2', memberId: 'm2', month: MONTH, dueDate: `${MONTH}-10`,
        lines: [{ kind: 'MONTHLY_FEE', description: 'Mensalidade', amount: 70 }],
        total: 70, paidAmount: 70, outstanding: 0, status: 'PAID', adjustsChargeId: null,
    },
    {
        id: 'c3', memberId: 'm3', month: MONTH, dueDate: `${MONTH}-10`,
        lines: [{ kind: 'MONTHLY_FEE', description: 'Mensalidade', amount: 70 }],
        total: 70, paidAmount: 0, outstanding: 70, status: 'CANCELLED', adjustsChargeId: null,
    },
];
const MEMBERS = [
    { id: 'm1', fullName: 'Ana Souza', status: 'ACTIVE' },
    { id: 'm2', fullName: 'Bruno Lima', status: 'ACTIVE' },
    { id: 'm3', fullName: 'Davi Alves', status: 'ACTIVE' },
];

describe('BillingMonthPage', () => {
    let http: HttpTestingController;

    function setup(manager: boolean, months: object[] = []) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [BillingMonthPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(BillingMonthPage);
        fixture.detectChanges();
        if (manager) {
            http.expectOne(`${BASE}/members`).flush(MEMBERS);
            http.expectOne(`${BASE}/billing/months`).flush({ months, history: [] });
            http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush(CHARGES);
        }
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, selector: string, value: string) => {
        const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
        input.value = value;
        input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    };
    const click = (el: HTMLElement, text: string) =>
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === text)!.click();

    afterEach(() => http.verify());

    it('manager sees every charge with names, status and totals that ignore cancelled ones', () => {
        const { el } = setup(true);
        expect(el.querySelectorAll('.item').length).toBe(3);
        expect(el.textContent).toContain('Ana Souza');
        expect(el.textContent).toContain('Pago em parte');
        expect(el.textContent).toContain('Cancelada');
        const summary = el.querySelector('.summary')!.textContent!;
        expect(summary).toContain('170,00'); // 100 + 70, sem a cancelada
        expect(summary).toContain('110,00'); // pago
        expect(summary).toContain('60,00'); // em aberto
    });

    it('member sees what the back returns for him, read-only, with a link to his statement', () => { // NOVO
        const { fixture, el } = setup(false);
        http.expectOne(`${BASE}/members/me`).flush({ id: 'm2', fullName: 'Bruno Lima', status: 'ACTIVE' });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush([CHARGES[1]]); // NOVO: o back já filtra
        fixture.detectChanges();
        expect(el.querySelectorAll('.item').length).toBe(1);
        expect(el.textContent).toContain('Você');
        expect(el.querySelector('.actions')).toBeNull();
        expect(el.querySelector('.toolbar-actions a')?.textContent).toContain('Meu extrato'); // NOVO
        expect(el.textContent).not.toContain('Gerar cobranças'); // NOVO
    });

    it('member without a linked cadastro gets a clear message', () => {
        const { fixture, el } = setup(false);
        http.expectOne(`${BASE}/members/me`).flush({ detail: 'x', code: 'MEMBER_NOT_LINKED' }, { status: 404, statusText: 'Not Found' });
        fixture.detectChanges();
        expect(el.textContent).toContain('não está vinculado');
    });

    it('generates the month and reloads the charges', () => {
        const { fixture, el } = setup(true);
        click(el, 'Gerar cobranças');
        const req = http.expectOne(`${BASE}/billing/months/${MONTH}/generate`);
        expect(req.request.method).toBe('POST');
        req.flush({ month: MONTH, created: 5, alreadyIssued: 1, totalCreated: 350 });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush(CHARGES);
        fixture.detectChanges();
        expect(el.textContent).toContain('5 cobrança(s) criada(s), 1 já existia(m)');
        expect(el.textContent).toContain('350,00');
    });

    it('records a payment prefilled with the outstanding amount', () => {
        const { fixture, el } = setup(true);
        click(el, 'Registrar pagamento');
        fixture.detectChanges();
        expect(el.querySelector<HTMLInputElement>('#valor-c1')!.value).toBe('60,00');
        type(el, '#forma-c1', 'CASH');
        type(el, '#obs-c1', '  Em mãos  ');
        click(el, 'Confirmar');

        const req = http.expectOne(`${BASE}/billing/payments`);
        expect(req.request.body).toMatchObject({ memberId: 'm1', chargeId: 'c1', amount: 60, method: 'CASH', note: 'Em mãos' });
        expect(req.request.body.occurredOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        req.flush({ memberId: 'm1', chargeId: 'c1', appliedToCharge: 60, addedToCredit: 5, chargeStatus: 'PAID', chargeOutstanding: 0 });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush(CHARGES);
        fixture.detectChanges();
        expect(el.textContent).toContain('Pagamento de R$');
        expect(el.textContent).toContain('viraram crédito');
    });

    it('rejects an invalid payment amount locally', () => {
        const { fixture, el } = setup(true);
        click(el, 'Registrar pagamento');
        fixture.detectChanges();
        type(el, '#valor-c1', 'abc');
        click(el, 'Confirmar');
        fixture.detectChanges();
        expect(el.querySelector('.panel .form-error')?.textContent).toContain('valor válido');
    });

    it('cancels a charge only after the confirmation question', () => {
        const { fixture, el } = setup(true);
        click(el, 'Cancelar'); // abre a pergunta no c1
        fixture.detectChanges();
        expect(el.textContent).toContain('Cancelar esta cobrança');
        click(el, 'Sim, cancelar');
        const req = http.expectOne(`${BASE}/billing/charges/c1/cancel`);
        req.flush({ chargeId: 'c1', status: 'CANCELLED' });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush(CHARGES);
        fixture.detectChanges();
        expect(el.textContent).toContain('Cobrança cancelada.');
    });

    it('saves the member month setting and points to recalculation', () => {
        const { fixture, el } = setup(true);
        click(el, 'Ajustar mês');
        fixture.detectChanges();
        type(el, '#trat-c1', 'EXEMPT');
        click(el, 'Confirmar');
        const req = http.expectOne(`${BASE}/billing/months/${MONTH}/members/m1/setting`);
        expect(req.request.body).toEqual({ treatment: 'EXEMPT', dueDay: null, billableDays: null });
        req.flush(null, { status: 204, statusText: 'No Content' });
        fixture.detectChanges();
        expect(el.textContent).toContain('Recalcular mês');
    });

    it('regenerates charging the difference and shows the summary', () => {
        const { fixture, el } = setup(true);
        click(el, 'Recalcular mês');
        fixture.detectChanges();
        click(el, 'Confirmar');
        const req = http.expectOne(`${BASE}/billing/months/${MONTH}/regenerate`);
        expect(req.request.body).toEqual({ chargeDifference: true, adjustmentDueDate: null });
        req.flush({ month: MONTH, recalculated: 3, adjustmentsCreated: 1, totalAdjustments: 10, keptAsIs: 2 });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush(CHARGES);
        fixture.detectChanges();
        expect(el.textContent).toContain('3 recalculada(s), 1 ajuste(s) criado(s)');
    });

    it('requires a reason of at least 5 characters to reopen a closed month', () => {
        const { fixture, el } = setup(true, [{ month: MONTH, status: 'CLOSED', changedAt: null, changedBy: null, reason: null }]);
        expect(el.querySelector('.banner')?.textContent).toContain('fechado');
        click(el, 'Reabrir mês');
        fixture.detectChanges();
        type(el, '#motivo-reabre', 'abc');
        click(el, 'Confirmar');
        fixture.detectChanges();
        expect(el.querySelector('.form-error')?.textContent).toContain('mínimo de 5');

        type(el, '#motivo-reabre', 'Pagamento esquecido');
        click(el, 'Confirmar');
        const req = http.expectOne(`${BASE}/billing/months/${MONTH}/reopen`);
        expect(req.request.body).toEqual({ reason: 'Pagamento esquecido' });
        req.flush({ month: MONTH, status: 'OPEN', changedAt: null, changedBy: 'g', reason: 'Pagamento esquecido' });
        http.expectOne(`${BASE}/billing/months`).flush({ months: [], history: [] });
        fixture.detectChanges();
        expect(el.querySelector('.banner')).toBeNull();
    });

    it('validates the default due day between 1 and 28', () => {
        const { fixture, el } = setup(true);
        click(el, 'Vencimento padrão');
        fixture.detectChanges();
        type(el, '#dia-venc', '31');
        click(el, 'Confirmar');
        fixture.detectChanges();
        expect(el.querySelector('.form-error')?.textContent).toContain('1 a 28');
        type(el, '#dia-venc', '12');
        click(el, 'Confirmar');
        const req = http.expectOne(`${BASE}/billing/settings`);
        expect(req.request.body).toEqual({ dueDay: 12 });
        req.flush(null, { status: 204, statusText: 'No Content' });
    });

    it('loads another month when the picker changes', () => {
        const { el } = setup(true);
        type(el, '#mes-cobranca', '2027-03');
        el.querySelector('#mes-cobranca')!.dispatchEvent(new Event('change'));
        http.expectOne(`${BASE}/billing/months/2027-03/charges`).flush([]);
    });

    it('manager exports the month as CSV or PDF, and a failure shows the server message', () => { // NOVO
        const { fixture, el } = setup(true);
        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined });
        const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        click(el, 'Exportar CSV');
        const csv = http.expectOne((req) => req.url === `${BASE}/billing/months/${MONTH}/export`);
        expect(csv.request.params.get('format')).toBe('csv');
        csv.flush(new Blob(['a;b']), { headers: { 'Content-Disposition': 'attachment; filename="cobrancas.csv"' } });
        fixture.detectChanges();
        expect(anchor).toHaveBeenCalledOnce();
        click(el, 'Exportar PDF');
        const pdf = http.expectOne((req) => req.url === `${BASE}/billing/months/${MONTH}/export`);
        expect(pdf.request.params.get('format')).toBe('pdf');
        pdf.flush(new Blob([JSON.stringify({ detail: 'Mês sem cobranças.' })]), { status: 422, statusText: 'Unprocessable' });
        // o erro de download chega como Blob; a leitura do texto é assíncrona
        return fixture.whenStable().then(() => {
            fixture.detectChanges();
            expect(el.querySelector('.alert')?.textContent).toContain('Mês sem cobranças.');
            anchor.mockRestore();
        });
    });

    it('member gets no export buttons', () => { // NOVO
        const { fixture, el } = setup(false);
        http.expectOne(`${BASE}/members/me`).flush({ id: 'm2', fullName: 'Bruno Lima', status: 'ACTIVE' });
        http.expectOne(`${BASE}/billing/months/${MONTH}/charges`).flush([CHARGES[1]]);
        fixture.detectChanges();
        expect(el.textContent).not.toContain('Exportar CSV');
    });
});
