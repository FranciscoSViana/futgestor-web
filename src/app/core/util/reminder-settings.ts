export const OFFSET_MIN = -30;
export const OFFSET_MAX = 60;
export const OFFSET_MAX_COUNT = 6;
export const TEMPLATE_MAX = 1000;

/** Um campo que o gestor pode encaixar na mensagem. `key` é o nome técnico do back; `label` é o que o gestor vê. */
export interface TemplateField {
    readonly key: string;
    readonly label: string;
    readonly example: string;
}

export const GROUP_FIELDS: readonly TemplateField[] = [
    { key: 'quantidade', label: 'Quantidade de cobranças', example: '3' },
    { key: 'total', label: 'Total em aberto', example: 'R$ 180,00' },
];

export const INDIVIDUAL_FIELDS: readonly TemplateField[] = [
    { key: 'nome', label: 'Nome', example: 'Ana' },
    { key: 'valor', label: 'Valor', example: 'R$ 60,00' },
    { key: 'vencimento', label: 'Vencimento', example: '10/01/2027' },
    { key: 'quantidade', label: 'Quantidade de cobranças', example: '1' },
];

/** Dias de lembrete digitados ("-3, 0, 5"). Devolve a lista ordenada e sem repetição, ou null se estiver fora das regras. */
export function parseOffsets(text: string): number[] | null {
    const parts = text.split(/[\s,;]+/).filter((part) => part !== '');
    if (parts.length === 0 || !parts.every((part) => /^-?\d+$/.test(part))) {
        return null;
    }
    const values = [...new Set(parts.map(Number))].sort((a, b) => a - b);
    if (values.length > OFFSET_MAX_COUNT || values.some((value) => value < OFFSET_MIN || value > OFFSET_MAX)) {
        return null;
    }
    return values;
}

/** "-3, 0, 5" vira "3 dias antes do vencimento, no dia do vencimento, 5 dias depois do vencimento". */
export function describeOffsets(offsets: readonly number[]): string {
    return offsets
        .map((day) => {
            if (day === 0) {
                return 'no dia do vencimento';
            }
            const n = Math.abs(day);
            return `${n} ${n === 1 ? 'dia' : 'dias'} ${day < 0 ? 'antes' : 'depois'} do vencimento`;
        })
        .join(', ');
}

/** Texto do back ({nome}) para o texto que o gestor edita ([Nome]). Campos que não conhece ficam como estão. */
export function toDisplay(stored: string, fields: readonly TemplateField[]): string {
    return stored.replace(/\{([^{}]*)}/g, (whole, key: string) => {
        const field = fields.find((f) => f.key === key);
        return field ? `[${field.label}]` : whole;
    });
}

/** Texto do gestor ([Nome]) para o formato do back ({nome}). */
export function toStored(display: string, fields: readonly TemplateField[]): string {
    return display.replace(/\[([^[\]]*)]/g, (whole, label: string) => {
        const field = fields.find((f) => f.label === label);
        return field ? `{${field.key}}` : whole;
    });
}

/** Confere o texto que o gestor editou. Null = tudo certo. */
export function templateError(display: string, fields: readonly TemplateField[], forbidNames: boolean): string | null {
    if (display.length > TEMPLATE_MAX) {
        return `A mensagem aceita no máximo ${TEMPLATE_MAX} caracteres.`;
    }
    if (forbidNames && display.includes('[Nome]')) {
        return 'A mensagem do grupo não pode citar nomes.';
    }
    if (display.includes('{') || display.includes('}')) {
        return 'Não use chaves. Para encaixar um dado, use os botões acima da mensagem.';
    }
    for (const match of display.matchAll(/\[([^[\]]*)]/g)) {
        if (!fields.some((field) => field.label === match[1])) {
            return `Não reconheço [${match[1]}]. Use os botões acima da mensagem para encaixar um dado.`;
        }
    }
    return null;
}

/** Troca os campos [Nome], [Valor]... por exemplos, para o gestor ver como a mensagem fica. */
export function previewMessage(display: string, fields: readonly TemplateField[]): string {
    return display.replace(/\[([^[\]]*)]/g, (whole, label: string) => {
        const field = fields.find((f) => f.label === label);
        return field ? field.example : whole;
    });
}
