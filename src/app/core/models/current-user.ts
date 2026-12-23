export interface Membership {
    groupId: string;
    /** Slug e nome do grupo (back 9.4). Opcionais enquanto o back antigo não os envia. */ // NOVO
    groupSlug?: string; // NOVO
    groupName?: string; // NOVO
    role: string;
}

/** Resposta de POST /api/v1/auth/login e GET /api/v1/auth/me. */
export interface CurrentUser {
    userId: string;
    email: string;
    fullName: string;
    memberships: Membership[];
}
