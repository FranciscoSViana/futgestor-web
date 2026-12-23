import { formatMoney, formatMonth, parseMoney } from './money';

describe('money', () => {
    it('parses Brazilian and plain decimal formats', () => {
        expect(parseMoney('1.234,50')).toBe(1234.5);
        expect(parseMoney('R$ 80')).toBe(80);
        expect(parseMoney('80,5')).toBe(80.5);
        expect(parseMoney('80.25')).toBe(80.25);
    });

    it('rejects empty, zero, negative, text and more than two decimals', () => {
        for (const text of ['', '  ', '0', '0,00', '-5', 'abc', '10,999', '1,2,3']) {
            expect(parseMoney(text)).toBeNull();
        }
    });

    it('formats currency and months for display', () => {
        expect(formatMoney(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50');
        expect(formatMonth('2026-12')).toBe('12/2026');
        expect(formatMonth('xx')).toBe('xx');
    });
});
