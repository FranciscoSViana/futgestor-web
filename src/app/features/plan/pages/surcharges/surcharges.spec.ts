import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { Surcharges } from './surcharges';

const ITEMS = [
    {
        id: 's1', name: 'Churrasco', recurring: false, firstMonth: '2026-12', inactiveFrom: null, deactivated: false,
        currentAmount: 30, amountHistory: [{ effectiveFrom: '2026-12', amount: 30 }], exemptMembers: ['m1'],
    },
    {
        id: 's2', name: 'Bola', recurring: true, firstMonth: '2026-01', inactiveFrom: '2026-10', deactivated: true,
        currentAmount: null, amountHistory: [{ effectiveFrom: '2026-01', amount: 5 }], exemptMembers: [],
    },
];
const MEMBERS = [
    { id: 'm1', fullName: 'Ana Souza', status: 'ACTIVE' },
    { id: 'm2', fullName: 'Bruno Lima', status: 'ACTIVE' },
    { id: 'm3', fullName: 'Davi Alves', status: 'INACTIVE' },
];

describe('Surcharges', () => {
    let http: HttpTestingController;

    function setup(manager: boolean) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [Surcharges],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(Surcharges);
        fixture.detectChanges();
        http.expectOne('/api/v1/g/tqfc/surcharges').flush(ITEMS);
        http.expectOne('/api/v1/g/tqfc/members').flush(MEMBERS);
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

    it('lists surcharges with exempt member names and the inactive mark; members cannot edit', () => {
        const { el } = setup(false);
        expect(el.querySelectorAll('.item').length).toBe(2);
        expect(el.textContent).toContain('Isentos: Ana Souza');
        expect(el.textContent).toContain('Inativo desde 10/2026');
        expect(el.querySelector('form')).toBeNull();
        expect(el.querySelector('.item-actions')).toBeNull();
    });

    it('creates a surcharge from a Brazilian amount', () => {
        const { fixture, el } = setup(true);
        type(el, '#ac-nome', 'Confraternização');
        type(el, '#ac-valor', '45,50');
        type(el, '#ac-mes', '2027-01');
        el.querySelector<HTMLInputElement>('input[type="checkbox"]')!.click();
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/surcharges');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({ name: 'Confraternização', amount: 45.5, firstMonth: '2027-01', recurring: true });
        req.flush({ ...ITEMS[0], id: 's3', name: 'Confraternização' });
        fixture.detectChanges();
        expect(el.querySelectorAll('.item').length).toBe(3);
    });

    it('adjusts the amount of a surcharge', () => {
        const { fixture, el } = setup(true);
        click(el, 'Reajustar valor');
        fixture.detectChanges();
        type(el, '#novo-valor-s1', '35');
        type(el, '#vale-s1', '2027-02');
        click(el, 'Confirmar');

        const req = http.expectOne('/api/v1/g/tqfc/surcharges/s1/amount');
        expect(req.request.body).toEqual({ effectiveFrom: '2027-02', amount: 35 });
        req.flush({ ...ITEMS[0], currentAmount: 35 });
        fixture.detectChanges();
        expect(el.textContent).toContain('35,00');
    });

    it('blocks an incomplete exemption without calling the API, then exempts the chosen member', () => {
        const { fixture, el } = setup(true);
        click(el, 'Isenções');
        fixture.detectChanges();
        click(el, 'Confirmar');
        fixture.detectChanges();
        expect(el.querySelector('.panel .form-error')?.textContent).toContain('Escolha o membro');
        expect(el.querySelectorAll('#membro-s1 option').length).toBe(3); // "Escolha…" + 2 não inativos

        type(el, '#membro-s1', 'm2');
        click(el, 'Confirmar');
        const req = http.expectOne('/api/v1/g/tqfc/surcharges/s1/exemptions');
        expect(req.request.body).toEqual({ memberId: 'm2', action: 'EXEMPT' });
        req.flush({ ...ITEMS[0], exemptMembers: ['m1', 'm2'] });
        fixture.detectChanges();
        expect(el.textContent).toContain('Ana Souza, Bruno Lima');
    });

    it('shows the server message when deactivation is refused', () => {
        const { fixture, el } = setup(true);
        click(el, 'Inativar');
        fixture.detectChanges();
        click(el, 'Confirmar');
        http.expectOne('/api/v1/g/tqfc/surcharges/s1/deactivate').flush(
            { detail: 'Mês anterior ao primeiro mês de cobrança.' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('.panel .form-error')?.textContent).toContain('anterior ao primeiro mês');
    });
});
