/** Configuração dos lembretes de cobrança (GET e PUT /billing/notifications/settings). */
export interface NotificationSettings {
    groupMessageEnabled: boolean;
    individualMessageEnabled: boolean;
    emailEnabled: boolean;
    smsEnabled: boolean;
    reminderOffsets: number[];
    /** Nulo quando o grupo usa o modelo padrão. */
    groupTemplate: string | null;
    individualTemplate: string | null;
    customized: boolean;
    updatedAt: string;
    updatedBy: string;
}

export type NotificationSettingsInput = Pick<
    NotificationSettings,
    | 'groupMessageEnabled'
    | 'individualMessageEnabled'
    | 'emailEnabled'
    | 'smsEnabled'
    | 'reminderOffsets'
    | 'groupTemplate'
    | 'individualTemplate'
>;

/** Mesmos textos padrão do back (MessageTemplates), só para mostrar ao gestor o que vale quando o campo fica em branco. */
export const DEFAULT_GROUP_TEMPLATE =
    'Pessoal, lembrete: temos {quantidade} cobrança(s) em aberto, somando {total}. ' +
    'Quem ainda não acertou, por favor regularize. Obrigado!';
export const DEFAULT_INDIVIDUAL_TEMPLATE =
    'Olá, {nome}! Passando para lembrar da sua cobrança de {valor}, com vencimento em {vencimento}. ' +
    'Qualquer dúvida, é só chamar.';
