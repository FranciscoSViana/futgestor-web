import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { Venues } from './venues';

const ITEMS = [
    { id: 'v1', name: 'Arena Norte', active: true, currentRent: 800, rentHistory: [{ effectiveFrom: '2026-01', amount: 700 }, { effectiveFrom: '2026-07', amount: 800 }] },
    { id: 'v2', name: 'Quadra Velha', active: false, currentRent: null, rentHistory: [] },
];

describe('Venues', () => {
    let http: HttpTestingController;

    function setup(manager: boolean) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [Venues],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(Venues);
        fixture.detectChanges();
        http.expectOne('/api/v1/g/tqfc/venues').flush(ITEMS);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, selector: string, value: string) => {
        const input = el.querySelector<HTMLInputElement>(selector)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const click = (el: HTMLElement, text: string) =>
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === text)!.click();

    afterEach(() => http.verify());

    it('shows venues, rent and history; members get no controls', () => {
        const { el } = setup(false);
        expect(el.textContent).toContain('Arena Norte');
        expect(el.textContent).toContain('800,00 por mês');
        expect(el.textContent).toContain('sem valor vigente');
        expect(el.querySelectorAll('.history li').length).toBe(2);
        expect(el.querySelector('form')).toBeNull();
    });

    it('creates a venue with null start month when left blank', () => {
        const { fixture, el } = setup(true);
        type(el, '#qd-nome', 'Arena Sul');
        type(el, '#qd-valor', '950');
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

        const req = http.expectOne('/api/v1/g/tqfc/venues');
        expect(req.request.body).toEqual({ name: 'Arena Sul', monthlyRent: 950, effectiveFrom: null });
        req.flush({ id: 'v3', name: 'Arena Sul', active: true, currentRent: 950, rentHistory: [] });
        fixture.detectChanges();
        expect(el.querySelectorAll('.item').length).toBe(3);
    });

    it('changes the rent from a chosen month', () => {
        const { fixture, el } = setup(true);
        click(el, 'Alterar locação');
        fixture.detectChanges();
        type(el, '#locacao-v1', '900,00');
        type(el, '#vale-v1', '2027-02');
        click(el, 'Confirmar');

        const req = http.expectOne('/api/v1/g/tqfc/venues/v1/rent');
        expect(req.request.body).toEqual({ effectiveFrom: '2027-02', monthlyRent: 900 });
        req.flush({ ...ITEMS[0], currentRent: 900 });
        fixture.detectChanges();
        expect(el.textContent).toContain('900,00 por mês');
    });

    it('renames a venue and rejects a too short name locally', () => {
        const { fixture, el } = setup(true);
        click(el, 'Renomear');
        fixture.detectChanges();
        type(el, '#nome-v1', 'A');
        click(el, 'Confirmar');
        fixture.detectChanges();
        expect(el.querySelector('.panel .form-error')?.textContent).toContain('de 2 a 80');

        type(el, '#nome-v1', 'Arena Central');
        click(el, 'Confirmar');
        const req = http.expectOne('/api/v1/g/tqfc/venues/v1');
        expect(req.request.body).toEqual({ name: 'Arena Central' });
        req.flush({ ...ITEMS[0], name: 'Arena Central' });
        fixture.detectChanges();
        expect(el.textContent).toContain('Arena Central');
    });

    it('deactivates an active venue and reactivates an inactive one', () => {
        const { fixture, el } = setup(true);
        click(el, 'Inativar');
        const first = http.expectOne('/api/v1/g/tqfc/venues/v1/status');
        expect(first.request.body).toEqual({ action: 'DEACTIVATE' });
        first.flush({ ...ITEMS[0], active: false });
        fixture.detectChanges();

        const reactivate = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).filter((b) => b.textContent?.trim() === 'Reativar');
        expect(reactivate.length).toBe(2);
        reactivate[1].click();
        const second = http.expectOne('/api/v1/g/tqfc/venues/v2/status');
        expect(second.request.body).toEqual({ action: 'REACTIVATE' });
        second.flush({ ...ITEMS[1], active: true });
    });
});
