import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MonthInput, maskMonth } from './month-input';

@Component({
    template: `<input type="month" [value]="month()" (input)="month.set($any($event.target).value)" />`,
    imports: [MonthInput],
})
class Host {
    month = signal('');
}

describe('maskMonth', () => {
    it('põe o hífen depois do ano e ignora o que não é número', () => {
        expect(maskMonth('202607')).toBe('2026-07');
        expect(maskMonth('2026')).toBe('2026');
        expect(maskMonth('2026-0')).toBe('2026-0');
        expect(maskMonth('26/07')).toBe('2607');
        expect(maskMonth('2026-07-15')).toBe('2026-07');
    });
});

describe('MonthInput', () => {
    afterEach(() => (MonthInput.forceFallback = false));

    function setup(fallback: boolean) {
        MonthInput.forceFallback = fallback;
        const fixture = TestBed.createComponent(Host);
        fixture.detectChanges();
        return { fixture, input: fixture.nativeElement.querySelector('input') as HTMLInputElement };
    }

    it('sem seletor nativo: mostra a dica, pede teclado numérico e formata ao digitar', () => {
        const { fixture, input } = setup(true);
        expect(input.placeholder).toBe('AAAA-MM');
        expect(input.getAttribute('inputmode')).toBe('numeric');

        input.type = 'text'; // o jsdom aceita month; aqui simulamos o navegador sem seletor
        input.value = '202607';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();

        expect(input.value).toBe('2026-07');
        expect(fixture.componentInstance.month()).toBe('2026-07');
    });

    it('com seletor nativo: não mexe no campo', () => {
        const { input } = setup(false);
        expect(input.placeholder).toBe('');
        expect(input.getAttribute('inputmode')).toBeNull();
    });
});
