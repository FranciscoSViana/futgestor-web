import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { BillingApiService } from './billing-api.service';

describe('BillingApiService', () => {
    let http: HttpTestingController;
    let api: BillingApiService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        api = TestBed.inject(BillingApiService);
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

    it('reads charges, months and my member', () => {
        api.listCharges('2026-12').subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/charges', 'GET');
        api.listMonths().subscribe();
        expectCall('/api/v1/g/tqfc/billing/months', 'GET');
        api.myMember().subscribe();
        expectCall('/api/v1/g/tqfc/members/me', 'GET');
        api.myStatement().subscribe(); // NOVO
        expectCall('/api/v1/g/tqfc/billing/me/statement', 'GET'); // NOVO
    });

    it('generates, regenerates, closes and reopens a month', () => {
        api.generate('2026-12').subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/generate', 'POST', {});
        api.regenerate('2026-12', true, null).subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/regenerate', 'POST', { chargeDifference: true, adjustmentDueDate: null });
        api.closeMonth('2026-12', null).subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/close', 'POST', { reason: null });
        api.reopenMonth('2026-12', 'Pagamento esquecido').subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/reopen', 'POST', { reason: 'Pagamento esquecido' });
    });

    it('saves settings and records payments, cancellations, reversals and opening balances', () => {
        api.setMemberSetting('2026-12', 'm1', { treatment: 'EXEMPT', dueDay: null, billableDays: null }).subscribe();
        expectCall('/api/v1/g/tqfc/billing/months/2026-12/members/m1/setting', 'PUT', { treatment: 'EXEMPT', dueDay: null, billableDays: null });
        api.updateDueDay(10).subscribe();
        expectCall('/api/v1/g/tqfc/billing/settings', 'PUT', { dueDay: 10 });
        const payment = { memberId: 'm1', chargeId: 'c1', amount: 50, occurredOn: '2026-12-22', method: 'PIX' as const, note: null };
        api.recordPayment(payment).subscribe();
        expectCall('/api/v1/g/tqfc/billing/payments', 'POST', payment);
        api.cancelCharge('c1').subscribe();
        expectCall('/api/v1/g/tqfc/billing/charges/c1/cancel', 'POST', {});
        api.statement('m1').subscribe();
        expectCall('/api/v1/g/tqfc/billing/members/m1/statement', 'GET');
        api.reverseEntry('e1', null, 'Lançado errado').subscribe();
        expectCall('/api/v1/g/tqfc/billing/ledger-entries/e1/reversal', 'POST', { occurredOn: null, note: 'Lançado errado' });
        const balance = { memberId: 'm1', type: 'DEBT' as const, amount: 80, cutoffDate: '2026-01-01', note: null };
        api.setOpeningBalance(balance).subscribe();
        expectCall('/api/v1/g/tqfc/billing/opening-balances', 'POST', balance);
    });

    it('downloads exports and the template as files, and imports the opening balances as multipart', () => { // NOVO
        let name = '';
        api.exportMonth('2026-12', 'csv').subscribe((file) => (name = file.fileName));
        const month = http.expectOne((r) => r.url === '/api/v1/g/tqfc/billing/months/2026-12/export');
        expect(month.request.params.get('format')).toBe('csv');
        expect(month.request.responseType).toBe('blob');
        month.flush(new Blob(['x']));
        expect(name).toBe('cobrancas-2026-12.csv'); // sem cabeçalho: nome padrão

        api.exportStatement('m 1', 'pdf').subscribe();
        const statement = http.expectOne((r) => r.url === '/api/v1/g/tqfc/billing/members/m%201/statement/export');
        expect(statement.request.params.get('format')).toBe('pdf');
        statement.flush(new Blob(['x']));

        api.openingBalanceTemplate().subscribe();
        http.expectOne('/api/v1/g/tqfc/billing/opening-balances/template').flush(new Blob(['x']));

        api.importOpeningBalances(new File(['x'], 'a.csv'), '2026-12-01', true, 'sha').subscribe();
        const upload = http.expectOne('/api/v1/g/tqfc/billing/opening-balances/import');
        const form = upload.request.body as FormData;
        expect(form.get('confirm')).toBe('true');
        expect(form.get('expectedSha256')).toBe('sha');
        expect(form.get('cutoffDate')).toBe('2026-12-01');
        expect(form.get('file')).toBeInstanceOf(File);
        upload.flush({});
    });
});
