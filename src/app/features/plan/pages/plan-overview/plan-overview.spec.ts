import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { PlanOverview } from './plan-overview';

const FEE = {
    currentFee: 50,
    history: [
        { effectiveFrom: '2026-01', amount: 40 },
        { effectiveFrom: '2026-07', amount: 50 },
    ],
};
const POLICY = { goalkeeperExempt: true, onLeaveCharged: false, midMonthEntry: 'PRORATED' };

describe('PlanOverview', () => {
    let http: HttpTestingController;

    function setup(manager: boolean, fee: object = FEE) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [PlanOverview],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: GroupSessionService,
                    useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) },
                },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(PlanOverview);
        fixture.detectChanges();
        http.expectOne('/api/v1/g/tqfc/monthly-fee').flush(fee);
        http.expectOne('/api/v1/g/tqfc/fee-policy').flush(POLICY);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    afterEach(() => http.verify());

    it('shows the current fee, the history and read-only rules to an ordinary member', () => {
        const { el } = setup(false);
        expect(el.querySelector('.current')?.textContent).toContain('50,00');
        expect(el.querySelectorAll('.history li').length).toBe(2);
        expect(el.querySelector('form')).toBeNull();
        expect(el.querySelector('.rules')?.textContent).toContain('Goleiro: não paga mensalidade');
        expect(el.querySelector('.rules')?.textContent).toContain('Licença: não paga');
    });

    it('offers the forms only to the manager', () => {
        const { el } = setup(true);
        expect(el.querySelectorAll('form').length).toBe(2);
    });

    it('says so when there is no fee yet and labels the form "Definir"', () => {
        const { el } = setup(true, { currentFee: null, history: [] });
        expect(el.textContent).toContain('Nenhuma mensalidade definida ainda.');
        expect(el.textContent).toContain('Definir mensalidade');
    });

    it('rejects an invalid amount without calling the API', () => {
        const { fixture, el } = setup(true);
        const input = el.querySelector<HTMLInputElement>('#valor')!;
        input.value = 'abc';
        input.dispatchEvent(new Event('input'));
        el.querySelectorAll<HTMLFormElement>('form')[0].dispatchEvent(new Event('submit'));
        fixture.detectChanges();
        expect(el.querySelector('.field-error')?.textContent).toContain('maior que zero');
    });

    it('sends a Brazilian-formatted amount and the starting month, then shows the new history', () => {
        const { fixture, el } = setup(true);
        const set = (id: string, value: string) => {
            const input = el.querySelector<HTMLInputElement>(id)!;
            input.value = value;
            input.dispatchEvent(new Event('input'));
        };
        set('#valor', '55,50');
        set('#a-partir', '2027-01');
        el.querySelectorAll<HTMLFormElement>('form')[0].dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/monthly-fee');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({ amount: 55.5, effectiveFrom: '2027-01' });
        req.flush({ currentFee: 50, history: [...FEE.history, { effectiveFrom: '2027-01', amount: 55.5 }] });
        fixture.detectChanges();

        expect(el.querySelectorAll('.history li').length).toBe(3);
        expect(el.textContent).toContain('Mensalidade salva.');
    });

    it('shows the server message when the fee is refused', () => {
        const { fixture, el } = setup(true);
        const input = el.querySelector<HTMLInputElement>('#valor')!;
        input.value = '60';
        input.dispatchEvent(new Event('input'));
        el.querySelectorAll<HTMLFormElement>('form')[0].dispatchEvent(new Event('submit'));

        http.expectOne('/api/v1/g/tqfc/monthly-fee').flush(
            { detail: 'Não é possível reajustar um mês que já passou.' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('.alert')?.textContent).toContain('já passou');
    });

    it('saves the policy as edited by the manager', () => {
        const { fixture, el } = setup(true);
        const box = el.querySelector<HTMLInputElement>('input[formControlName="onLeaveCharged"]')!;
        box.click();
        const select = el.querySelector<HTMLSelectElement>('#entrada-meio')!;
        select.value = 'FULL';
        select.dispatchEvent(new Event('change'));
        el.querySelectorAll<HTMLFormElement>('form')[1].dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/fee-policy');
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual({ goalkeeperExempt: true, onLeaveCharged: true, midMonthEntry: 'FULL' });
        req.flush(req.request.body);
        fixture.detectChanges();
        expect(el.textContent).toContain('Regras salvas.');
    });
});
