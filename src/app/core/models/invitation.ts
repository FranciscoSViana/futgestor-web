/** Resposta de POST /g/{slug}/invitations. O token só aparece nesta resposta. */
export interface InvitationIssued {
    invitationId: string;
    token: string;
    expiresAt: string; // ISO-8601
}

/** Corpo de POST /g/{slug}/invitations. */
export interface InviteInput {
    email: string;
    fullName: string;
    role: 'MEMBER' | 'MANAGER';
    memberId: string | null;
}
