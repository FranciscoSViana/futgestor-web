import { formatDate, isIsoDate, moneyInput, today } from './dates';

describe('dates', () => {
    it('formats and builds ISO dates', () => {
        expect(formatDate('2026-12-22')).toBe('22/12/2026');
        expect(today(new Date(2027, 0, 5))).toBe('2027-01-05');
    });

    it('validates real calendar dates only', () => {
        expect(isIsoDate('2026-02-28')).toBe(true);
        expect(isIsoDate('2026-02-31')).toBe(false);
        expect(isIsoDate('22/12/2026')).toBe(false);
        expect(isIsoDate('')).toBe(false);
    });

    it('fills money inputs with a comma', () => {
        expect(moneyInput(55.5)).toBe('55,50');
        expect(moneyInput(70)).toBe('70,00');
    });
});
