/**
 * Peso de participante no rateio: de 0 a 10, até 2 casas ("1", "1,5", "0", "2.00").
 * 0 = isento; 2 = paga o dobro. Devolve null se o texto não for um peso válido.
 */
export function parseWeight(text: string): number | null {
    const raw = text.trim();
    if (raw === '') {
        return null;
    }
    const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
        return null;
    }
    const value = Number(normalized);
    return value <= 10 ? value : null;
}

/** 1 → "1,00". */
export function formatWeight(value: number): string {
    return value.toFixed(2).replace('.', ',');
}
