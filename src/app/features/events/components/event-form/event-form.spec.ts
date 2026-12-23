import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { EventDetail, EventInput } from '../../../../core/models/event';
import { SharedModule } from '../../../../shared/shared-module';
import { EventForm } from './event-form';

describe('EventForm', () => {
    function setup(event: EventDetail | null = null) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [EventForm],
        });
        const fixture = TestBed.createComponent(EventForm);
        fixture.componentRef.setInput('event', event);
        const saved: EventInput[] = [];
        const state = { cancelled: false };
        fixture.componentInstance.save.subscribe((value) => saved.push(value));
        fixture.componentInstance.cancel.subscribe(() => (state.cancelled = true));
        fixture.detectChanges();
        const el = fixture.nativeElement as HTMLElement;
        const type = (selector: string, value: string) => {
            const input = el.querySelector<HTMLInputElement>(selector)!;
            input.value = value;
            input.dispatchEvent(new Event('input'));
        };
        const submit = () => {
            el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
            fixture.detectChanges();
        };
        return { fixture, saved, state, el, type, submit };
    }

    it('emits the typed values, normalising blanks to null and the cost to a number', () => {
        const { saved, type, submit } = setup();
        type('#ev-titulo', '  Churrasco de fim de ano ');
        type('#ev-data', '2026-12-20');
        type('#ev-custo', '1.234,50');
        submit();
        expect(saved).toEqual([
            { type: 'BARBECUE', title: 'Churrasco de fim de ano', date: '2026-12-20', location: null, notes: null, totalCost: 1234.5 },
        ]);
    });

    it('accepts a blank cost as zero', () => {
        const { saved, type, submit } = setup();
        type('#ev-titulo', 'Racha');
        submit();
        expect(saved[0].totalCost).toBe(0);
    });

    it('blocks a short title and a bad cost, showing the reason', () => {
        const { saved, el, type, submit } = setup();
        type('#ev-titulo', 'A');
        submit();
        expect(el.querySelector('.form-error')?.textContent).toContain('título');
        type('#ev-titulo', 'Racha');
        type('#ev-custo', 'abc');
        submit();
        expect(el.querySelector('.form-error')?.textContent).toContain('custo');
        expect(saved.length).toBe(0);
    });

    it('prefills when editing and shows the server error', () => {
        const { fixture, el } = setup({
            id: 'e1', type: 'MATCH', title: 'Amistoso', date: '2026-12-13', location: 'Arena', notes: 'Levar colete', totalCost: 80, participants: [],
        });
        expect(el.querySelector<HTMLInputElement>('#ev-titulo')!.value).toBe('Amistoso');
        expect(el.querySelector<HTMLInputElement>('#ev-custo')!.value).toBe('80,00');
        expect(el.querySelector<HTMLSelectElement>('#ev-tipo')!.value).toBe('MATCH');
        fixture.componentRef.setInput('serverError', 'Falha do servidor.');
        fixture.detectChanges();
        expect(el.querySelector('.form-error')?.textContent).toContain('Falha do servidor.');
    });

    it('emits cancel', () => {
        const { fixture, state, el } = setup();
        Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === 'Cancelar')!.click();
        fixture.detectChanges();
        expect(state.cancelled).toBe(true);
    });
});
