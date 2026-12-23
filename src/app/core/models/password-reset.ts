export type RecoveryChannel = 'MANUAL' | 'EMAIL' | 'WHATSAPP' | 'TELEGRAM';

/** Resposta de POST /g/{slug}/members/{id}/password-reset. O token só vem no canal MANUAL, uma vez. */
export interface PasswordResetIssued {
    channel: RecoveryChannel;
    delivered: boolean;
    token: string | null;
    expiresAt: string; // ISO-8601
}
