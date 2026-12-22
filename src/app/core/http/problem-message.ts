import { HttpErrorResponse } from '@angular/common/http';
import { ProblemDetail } from '../models/problem-detail';

/** Traduz um erro HTTP da API (RFC 9457) numa mensagem curta para mostrar ao usuário. */
export function problemMessage(
    error: unknown,
    fallback = 'Não foi possível concluir a operação. Tente novamente.',
): string {
    if (!(error instanceof HttpErrorResponse)) {
        return fallback;
    }
    if (error.status === 0) {
        return 'Não foi possível conectar ao servidor. Verifique sua conexão.';
    }
    const body = error.error as Partial<ProblemDetail> | null;
    if (body && Array.isArray(body.errors) && body.errors.length > 0) {
        return body.errors.map((fieldError) => fieldError.message).join(' ');
    }
    if (body && typeof body.detail === 'string' && body.detail.length > 0) {
        return body.detail;
    }
    if (error.status === 403) {
        return 'Você não tem permissão para esta operação.';
    }
    return fallback;
}
