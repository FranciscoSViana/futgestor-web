import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { BillingReportsPage } from './billing-reports';

const BASE = '/api/v1/g/tqfc/billing/reports';

const DELINQUENCY = {
    asOf: '2027-01-15',
    totalOutstanding: 180,
    members: [
        { memberId: 'm1', memberName: 'Ana Souza', overdueCharges: 2, outstanding: 120, oldestDueDate: '2026-11-10', daysLate: 66 },
        { memberId: 'm2', memberName: 'Bruno Lima', overdueCharges: 1, outstanding: 60, oldestDueDate: '2027-01-14', daysLate: 1 },
    ],
};

const COLLECTION = {
    from: '2026-08',
    to: '2027-01',
    billed: 600,
    paid: 450,
    outstanding: 150,
    months: [
        { month: '2026-12', billed: 300, paid: 250, outstanding: 50, chargeCount: 5, cancelledCount: 1 },
        { month: '2027-01', billed: 300, paid: 200, outstanding: 100, chargeCount: 5, cancelledCount: 0 },
    ],
};

describe('BillingReportsPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [BillingReportsPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(BillingReportsPage);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const isDelinquency = (req: { method: string; url: string }) =>
        req.method === 'GET' && req.url === `${BASE}/delinquency`;
    const isCollection = (req: { method: string; url: string }) =>
        req.method === 'GET' && req.url === `${BASE}/collection`;

    afterEach(() => http.verify());

    it('mostra a inadimplência e a arrecadação por mês', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        expect(el.textContent).toContain('Ana Souza');
        expect(el.textContent).toContain('2 cobranças vencidas');
        expect(el.textContent).toContain('1 dia de atraso');
        expect(el.textContent).toContain('15/01/2027');
        expect(el.textContent).toContain('12/2026');
        expect(el.textContent).toContain('1 cancelada(s)');
    });

    it('pede a arrecadação dos últimos seis meses por padrão', () => {
        setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        const req = http.expectOne(isCollection);
        expect(req.request.params.get('from')).toMatch(/^\d{4}-\d{2}$/);
        expect(req.request.params.get('to')).toMatch(/^\d{4}-\d{2}$/);
        expect(req.request.params.get('from')! < req.request.params.get('to')!).toBe(true);
        req.flush(COLLECTION);
    });

    it('avisa quando ninguém está em atraso', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush({ asOf: '2027-01-15', totalOutstanding: 0, members: [] });
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();
        expect(el.textContent).toContain('Ninguém em atraso');
    });

    it('não chama a API com mês inicial depois do final', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        const from = el.querySelector<HTMLInputElement>('#de')!;
        from.value = '2099-01';
        from.dispatchEvent(new Event('change'));
        fixture.detectChanges();

        http.expectNone(isCollection);
        expect(el.textContent).toContain('não pode ser depois do final');
    });

    it('exporta o CSV com a data escolhida', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined });
        const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

        Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
            .find((button) => button.textContent?.trim() === 'Exportar CSV')!
            .click();
        const req = http.expectOne((r) => r.url === `${BASE}/delinquency/export`);
        expect(req.request.params.get('asOf')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        req.flush(new Blob(['x']), {
            headers: { 'Content-Disposition': 'attachment; filename="inadimplencia-2027-01-15.csv"' },
        });
        expect(anchor).toHaveBeenCalled();
        anchor.mockRestore();
    });

    it('mostra o motivo quando o back recusa', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush({ detail: 'Sem permissão.' }, { status: 403, statusText: 'Forbidden' });
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('Sem permissão');
    });
});
