import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MyStatementPage } from './my-statement';

const URL = '/api/v1/g/tqfc/billing/me/statement';
const STATEMENT = {
    memberId: 'm1', totalCharged: 100, totalPaid: 40, totalOutstanding: 60, creditBalance: 5,
    charges: [{ id: 'c1', month: '2026-12', dueDate: '2026-12-10', total: 100, paidAmount: 40, outstanding: 60, status: 'PARTIALLY_PAID', adjustment: false }],
    entries: [
        { id: 'e1', kind: 'PAYMENT', amount: 40, signedAmount: 40, occurredOn: '2026-12-05', method: 'PIX', note: null, chargeId: 'c1', reversesEntryId: null },
        { id: 'e2', kind: 'REVERSAL', amount: 20, signedAmount: -20, occurredOn: '2026-12-07', method: null, note: 'Erro', chargeId: 'c1', reversesEntryId: 'e0' },
    ],
};

describe('MyStatementPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [MyStatementPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(false) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(MyStatementPage);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    afterEach(() => http.verify());

    it('shows totals, charges and entries read-only, with a reversal that has no payment method', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush(STATEMENT);
        fixture.detectChanges();
        expect(el.querySelector('.summary')!.textContent).toContain('60,00');
        expect(el.textContent).toContain('Pago em parte');
        expect(el.textContent).toContain('Estorno');
        expect(el.querySelector('button')).toBeNull();
        expect(el.querySelector('form')).toBeNull();
    });

    it('explains when the account has no linked member', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush(
            { detail: 'x', code: 'MEMBER_NOT_LINKED' },
            { status: 404, statusText: 'Not Found' },
        );
        fixture.detectChanges();
        expect(el.textContent).toContain('não está vinculado');
    });

    it('shows the server message on other errors', () => {
        const { fixture, el } = setup();
        http.expectOne(URL).flush({ detail: 'Falha temporária.' }, { status: 500, statusText: 'Server Error' });
        fixture.detectChanges();
        expect(el.querySelector('.alert')?.textContent).toContain('Falha temporária.');
    });
});
