export type GroupRole = 'MANAGER' | 'MEMBER';

/** Resposta de GET /api/v1/g/{slug}/me: o vínculo do usuário logado com o grupo. */
export interface GroupSession {
    groupId: string;
    groupSlug: string;
    fullName: string;
    role: GroupRole;
}
