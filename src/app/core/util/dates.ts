/** "2026-12-22" → "22/12/2026". */
export function formatDate(iso: string): string {
    const [year, month, day] = iso.split('-');
    return year && month && day ? `${day}/${month}/${year}` : iso;
}

/** Data de hoje no formato "AAAA-MM-DD", no fuso do navegador. */
export function today(now: Date = new Date()): string {
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${now.getFullYear()}-${month}-${day}`;
}

/** Data "AAAA-MM-DD" válida e existente (rejeita 2026-02-31). */
export function isIsoDate(text: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        return false;
    }
    const [year, month, day] = text.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** 55.5 → "55,50" (para preencher campo de valor). */
export function moneyInput(value: number): string {
    return value.toFixed(2).replace('.', ',');
}
