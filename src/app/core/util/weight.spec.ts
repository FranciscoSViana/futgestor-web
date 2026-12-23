import { formatWeight, parseWeight } from './weight';

describe('weight', () => {
    it('accepts 0 to 10 with up to two decimals, comma or dot', () => {
        expect(parseWeight('1')).toBe(1);
        expect(parseWeight('0')).toBe(0);
        expect(parseWeight('1,5')).toBe(1.5);
        expect(parseWeight(' 2.25 ')).toBe(2.25);
        expect(parseWeight('10')).toBe(10);
    });

    it('rejects blank, negative, too big, too precise or non-numeric text', () => {
        for (const bad of ['', '  ', '-1', '10,01', '11', '1,234', 'abc', '1,2,3']) {
            expect(parseWeight(bad)).toBeNull();
        }
    });

    it('formats with two decimals and a comma', () => {
        expect(formatWeight(1)).toBe('1,00');
        expect(formatWeight(0.5)).toBe('0,50');
    });
});
