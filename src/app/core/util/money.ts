const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** "1.234,50" ou "1234,5" ou "1234.50" → 1234.5. Devolve null se não for um valor positivo com até 2 casas. */
export function parseMoney(text: string): number | null {
    const raw = text.trim().replace(/^R\$\s*/, '');
    if (raw === '') {
        return null;
    }
    const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
        return null;
    }
    const value = Number(normalized);
    return value > 0 ? value : null;
}

/** 1234.5 → "R$ 1.234,50". */
export function formatMoney(value: number): string {
    return BRL.format(value);
}

/** "2026-12" → "12/2026". */
export function formatMonth(month: string): string {
    const [year, mm] = month.split('-');
    return year && mm ? `${mm}/${year}` : month;
}
