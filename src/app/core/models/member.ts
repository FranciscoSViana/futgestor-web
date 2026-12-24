export type MemberPosition = 'GOALKEEPER' | 'OUTFIELD';
export type MemberStatus = 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE';
export type MemberStatusAction = 'PUT_ON_LEAVE' | 'RETURN_FROM_LEAVE' | 'DEACTIVATE' | 'REACTIVATE';

/** Resposta de /api/v1/g/{slug}/members. */
export interface Member {
    id: string;
    fullName: string;
    phone: string | null;
    position: MemberPosition;
    joinedOn: string; // yyyy-MM-dd
    notes: string | null;
    status: MemberStatus;
    hasLogin: boolean;
}

/** Corpo de POST (cadastro) e PUT (edição) de membro. */
export interface MemberInput {
    fullName: string;
    phone: string | null;
    position: MemberPosition;
    joinedOn: string | null; // obrigatório na edição
    notes: string | null;
}

/** Papel de quem tem conta no grupo (GET /members/roles e PUT /members/{id}/role). */ // NOVO
export type GroupRole = 'MANAGER' | 'MEMBER'; // NOVO

export interface MemberRole { // NOVO
    memberId: string; // NOVO
    role: GroupRole; // NOVO
} // NOVO

/** Quem autorizou ser cobrado pelo WhatsApp (GET /members/collection-consents lista só quem autorizou). */ // NOVO
export interface CollectionConsent { // NOVO
    memberId: string; // NOVO
    whatsapp: boolean; // NOVO
} // NOVO
