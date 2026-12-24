/** Resposta de GET /members/{id}/personal-data: tudo o que o sistema guarda de identificável sobre o membro. */
export interface MemberPersonalData {
    memberId: string;
    fullName: string;
    phone: string | null;
    position: string;
    joinedOn: string;
    notes: string | null;
    status: string;
    anonymized: boolean;
    whatsappCollectionConsent: boolean;
    consentUpdatedAt: string | null;
    accountEmail: string | null;
    invitations: { email: string; status: string; createdAt: string; acceptedAt: string | null }[];
    exportedAt: string;
}

export interface AnonymizeResult {
    memberId: string;
    anonymizedAt: string;
}

export type PrivacyAction = 'EXPORT' | 'ANONYMIZE';

/** Linha do histórico de privacidade (GET /members/privacy-audit). */
export interface PrivacyAuditEntry {
    id: string;
    memberId: string;
    memberName: string;
    action: PrivacyAction;
    performedBy: string;
    performedAt: string;
}

/** Nome que o back dá a quem foi anonimizado. */
export const ANONYMIZED_NAME = 'Membro anonimizado';
