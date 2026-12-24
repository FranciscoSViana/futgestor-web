/**
 * Link de conversa do WhatsApp (wa.me) com o texto já escrito. Aceita o telefone como o gestor cadastrou
 * ("(98) 99999-0000", com ou sem 55). Devolve null quando não é um número brasileiro com DDD.
 */
export function whatsappUrl(phone: string | null, text: string): string | null {
    let digits = (phone ?? '').replace(/\D/g, '');
    if (digits.startsWith('55') && digits.length >= 12) {
        digits = digits.slice(2);
    }
    if (digits.length < 10 || digits.length > 11) {
        return null;
    }
    return `https://wa.me/55${digits}?text=${encodeURIComponent(text)}`;
}
