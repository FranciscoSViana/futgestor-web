import { FormControl } from '@angular/forms';
import { currentMonth, isMonth, moneyValidator, monthValidator } from './validators';

describe('validators', () => {
    it('accepts only AAAA-MM months', () => {
        expect(isMonth('2026-12')).toBe(true);
        for (const text of ['', '2026-13', '2026-00', '12/2026', '2026-1']) {
            expect(isMonth(text)).toBe(false);
        }
        expect(monthValidator(new FormControl('2026-01'))).toBeNull();
        expect(monthValidator(new FormControl(''))).toEqual({ month: true });
    });

    it('validates money like the plan screens do', () => {
        expect(moneyValidator(new FormControl('55,50'))).toBeNull();
        expect(moneyValidator(new FormControl('0'))).toEqual({ money: true });
    });

    it('gives the current month with a zero-padded number', () => {
        expect(currentMonth(new Date(2027, 0, 15))).toBe('2027-01');
        expect(currentMonth(new Date(2026, 11, 22))).toBe('2026-12');
    });
});
