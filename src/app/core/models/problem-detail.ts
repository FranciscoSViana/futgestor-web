export interface ProblemFieldError {
    field: string;
    message: string;
}

/** Erro padrão da API (RFC 9457) devolvido pelo GlobalExceptionHandler. */
export interface ProblemDetail {
    status: number;
    title: string;
    detail: string;
    code: string;
    errors?: ProblemFieldError[];
}
