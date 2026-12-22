import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage } from './problem-message';

const http = (status: number, body: unknown) => new HttpErrorResponse({ status, error: body });

describe('problemMessage', () => {
    it('junta as mensagens de validação por campo', () => {
        const error = http(400, { errors: [{ field: 'fullName', message: 'Nome muito curto.' }, { field: 'notes', message: 'Texto longo.' }] });
        expect(problemMessage(error)).toBe('Nome muito curto. Texto longo.');
    });

    it('usa o detail do erro de regra de negócio', () => {
        expect(problemMessage(http(422, { detail: 'Membro inativo não pode entrar em licença.' }))).toBe(
            'Membro inativo não pode entrar em licença.',
        );
    });

    it('explica falta de conexão e de permissão', () => {
        expect(problemMessage(http(0, null))).toContain('conectar ao servidor');
        expect(problemMessage(http(403, null))).toContain('permissão');
    });

    it('cai na mensagem padrão para qualquer outra coisa', () => {
        expect(problemMessage(new Error('x'), 'padrão')).toBe('padrão');
        expect(problemMessage(http(500, null), 'padrão')).toBe('padrão');
    });
});
