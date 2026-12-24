import {
    GROUP_FIELDS,
    INDIVIDUAL_FIELDS,
    describeOffsets,
    parseOffsets,
    previewMessage,
    templateError,
    toDisplay,
    toStored,
} from './reminder-settings';

describe('parseOffsets', () => {
    it('ordena, tira repetidos e aceita vírgula, espaço e ponto e vírgula', () => {
        expect(parseOffsets('5, 0; -3 0')).toEqual([-3, 0, 5]);
    });

    it('recusa vazio, texto, fora da faixa e mais de seis dias', () => {
        expect(parseOffsets('')).toBeNull();
        expect(parseOffsets('abc')).toBeNull();
        expect(parseOffsets('1.5')).toBeNull();
        expect(parseOffsets('-31')).toBeNull();
        expect(parseOffsets('61')).toBeNull();
        expect(parseOffsets('1,2,3,4,5,6,7')).toBeNull();
    });
});

describe('describeOffsets', () => {
    it('conta em palavras: antes, no dia e depois', () => {
        expect(describeOffsets([-3, 0, 1])).toBe(
            '3 dias antes do vencimento, no dia do vencimento, 1 dia depois do vencimento',
        );
        expect(describeOffsets([-1])).toBe('1 dia antes do vencimento');
    });
});

describe('toDisplay / toStored', () => {
    it('troca {nome} por [Nome] e volta', () => {
        const stored = 'Olá, {nome}! Sua cobrança de {valor} vence em {vencimento}.';
        const shown = toDisplay(stored, INDIVIDUAL_FIELDS);
        expect(shown).toBe('Olá, [Nome]! Sua cobrança de [Valor] vence em [Vencimento].');
        expect(toStored(shown, INDIVIDUAL_FIELDS)).toBe(stored);
    });

    it('usa o nome do campo no grupo', () => {
        expect(toDisplay('{quantidade} somando {total}', GROUP_FIELDS)).toBe(
            '[Quantidade de cobranças] somando [Total em aberto]',
        );
        expect(toStored('[Total em aberto]', GROUP_FIELDS)).toBe('{total}');
    });
});

describe('templateError', () => {
    it('aceita os campos conhecidos e recusa os desconhecidos', () => {
        expect(templateError('Oi [Nome], [Valor] em [Vencimento]', INDIVIDUAL_FIELDS, false)).toBeNull();
        expect(templateError('Oi [Apelido]', INDIVIDUAL_FIELDS, false)).toContain('[Apelido]');
    });

    it('manda usar os botões quando digitam chaves', () => {
        expect(templateError('Oi {nome}', INDIVIDUAL_FIELDS, false)).toContain('botões');
    });

    it('a mensagem do grupo não cita nomes', () => {
        expect(templateError('Oi [Nome]', GROUP_FIELDS, true)).toContain('não pode citar nomes');
        expect(templateError('Total [Total em aberto]', GROUP_FIELDS, true)).toBeNull();
    });

    it('recusa texto acima de 1000 caracteres', () => {
        expect(templateError('a'.repeat(1001), GROUP_FIELDS, true)).toContain('1000');
    });
});

describe('previewMessage', () => {
    it('troca os campos pelos exemplos e deixa o resto', () => {
        expect(previewMessage('Oi [Nome], [Valor]', INDIVIDUAL_FIELDS)).toBe('Oi Ana, R$ 60,00');
    });
});
