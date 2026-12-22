export interface Membership {
    groupId: string;
    role: string;
}

/** Resposta de POST /api/v1/auth/login e GET /api/v1/auth/me. */
export interface CurrentUser {
    userId: string;
    email: string;
    fullName: string;
    memberships: Membership[];
}
