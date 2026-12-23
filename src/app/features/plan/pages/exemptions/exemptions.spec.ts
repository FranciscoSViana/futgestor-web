import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { Exemptions } from './exemptions';

const ITEMS = [
    { id: 'e1', memberId: 'm1', from: '2026-10', until: null, reason: 'Desempregado', activeNow: true },
    { id: 'e2', memberId: 'm2', from: '2026-01', until: '2026-03', reason: null, activeNow: false },
];
const MEMBERS = [
    { id: 'm1', fullName: 'Ana Souza', status: 'ACTIVE' },
    { id: 'm2', fullName: 'Bruno Lima', status: 'ON_LEAVE' },
    { id: 'm3', fullName: 'Davi Alves', status: 'INACTIVE' },
];

describe('Exemptions', () => {
    let http: HttpTestingController;

    function setup(manager: boolean) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [Exemptions],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(Exemptions);
        fixture.detectChanges();
        http.expectOne('/api/v1/g/tqfc/fee-exemptions').flush(ITEMS);
        http.expectOne('/api/v1/g/tqfc/members').flush(MEMBERS);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, selector: string, value: string) => {
        const input = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
        input.value = value;
        input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    };

    afterEach(() => http.verify());

    it('lists exemptions with member names, period and status for everyone; only manager sees actions', () => {
        const { el } = setup(false);
        expect(el.textContent).toContain('Ana Souza');
        expect(el.textContent).toContain('De 10/2026 sem data de término');
        expect(el.textContent).toContain('De 01/2026 até 03/2026');
        expect(el.textContent).toContain('Vigente');
        expect(el.textContent).toContain('Fora do período');
        expect(el.querySelector('form')).toBeNull();
        expect(el.querySelector('.item-actions')).toBeNull();
    });

    it('requires a member before granting', () => {
        const { fixture, el } = setup(true);
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
        fixture.detectChanges();
        expect(el.querySelector('.field-error')?.textContent).toContain('Escolha o membro');
    });

    it('grants an open-ended exemption with trimmed reason and null until', () => {
        const { fixture, el } = setup(true);
        type(el, '#is-membro', 'm2');
        type(el, '#is-de', '2027-01');
        type(el, '#is-motivo', '  Lesão  ');
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/fee-exemptions');
        expect(req.request.body).toEqual({ memberId: 'm2', from: '2027-01', until: null, reason: 'Lesão' });
        req.flush({ id: 'e3', memberId: 'm2', from: '2027-01', until: null, reason: 'Lesão', activeNow: false });
        fixture.detectChanges();
        expect(el.querySelectorAll('.item').length).toBe(3);
    });

    it('ends an open-ended exemption', () => {
        const { fixture, el } = setup(true);
        el.querySelector<HTMLButtonElement>('.item-actions button')!.click(); // só e1 não tem término
        fixture.detectChanges();
        type(el, '#ate-e1', '2026-12');
        el.querySelector<HTMLFormElement>('.panel')!.dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/fee-exemptions/e1/end');
        expect(req.request.body).toEqual({ until: '2026-12' });
        req.flush({ ...ITEMS[0], until: '2026-12' });
        fixture.detectChanges();
        expect(el.textContent).toContain('De 10/2026 até 12/2026');
        expect(el.querySelector('.panel')).toBeNull();
    });
});
