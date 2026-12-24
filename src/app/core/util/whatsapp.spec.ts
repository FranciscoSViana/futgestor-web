import { whatsappUrl } from './whatsapp';

describe('whatsappUrl', () => {
    it('monta o link com 55, só dígitos e o texto codificado', () => {
        expect(whatsappUrl('(98) 99999-0000', 'Oi Ana, R$ 60,00 em aberto')).toBe(
            'https://wa.me/5598999990000?text=Oi%20Ana%2C%20R%24%2060%2C00%20em%20aberto',
        );
    });

    it('não duplica o 55 quando o telefone já vem com o país', () => {
        expect(whatsappUrl('+55 98 99999-0000', 'Oi')).toBe('https://wa.me/5598999990000?text=Oi');
    });

    it('aceita fixo com 10 dígitos', () => {
        expect(whatsappUrl('9833334444', 'Oi')).toBe('https://wa.me/559833334444?text=Oi');
    });

    it('devolve null sem telefone ou com número incompleto', () => {
        expect(whatsappUrl(null, 'Oi')).toBeNull();
        expect(whatsappUrl('', 'Oi')).toBeNull();
        expect(whatsappUrl('99999-0000', 'Oi')).toBeNull();
    });
});
