import { MemberPosition, MemberStatus } from '../../core/models/member';

export const POSITION_LABEL: Record<MemberPosition, string> = {
    GOALKEEPER: 'Goleiro',
    OUTFIELD: 'Linha',
};

export const STATUS_LABEL: Record<MemberStatus, string> = {
    ACTIVE: 'Ativo',
    ON_LEAVE: 'Em licença',
    INACTIVE: 'Inativo',
};
