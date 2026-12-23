import { ChargeStatus, PaymentMethod, StatementEntry } from '../models/billing';

const STATUS: Record<ChargeStatus, string> = {
    OPEN: 'Em aberto',
    PARTIALLY_PAID: 'Pago em parte',
    PAID: 'Pago',
    CANCELLED: 'Cancelada',
};

const METHOD: Record<PaymentMethod, string> = {
    PIX: 'Pix',
    CASH: 'Dinheiro',
    TRANSFER: 'Transferência',
    OTHER: 'Outro',
};

const ENTRY: Record<StatementEntry['kind'], string> = {
    PAYMENT: 'Pagamento',
    REVERSAL: 'Estorno',
    CREDIT_APPLICATION: 'Crédito aplicado',
};

export const chargeStatusLabel = (status: ChargeStatus): string => STATUS[status] ?? status;
export const paymentMethodLabel = (method: PaymentMethod | null): string => (method ? METHOD[method] ?? method : '');
export const entryKindLabel = (kind: StatementEntry['kind']): string => ENTRY[kind] ?? kind;

/** Reaproveita as cores do selo global: verde = pago, âmbar = pendente, cinza = cancelada. */
export function chargeBadge(status: ChargeStatus): 'ACTIVE' | 'ON_LEAVE' | 'INACTIVE' {
    if (status === 'PAID') {
        return 'ACTIVE';
    }
    return status === 'CANCELLED' ? 'INACTIVE' : 'ON_LEAVE';
}

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
    { value: 'PIX', label: METHOD.PIX },
    { value: 'CASH', label: METHOD.CASH },
    { value: 'TRANSFER', label: METHOD.TRANSFER },
    { value: 'OTHER', label: METHOD.OTHER },
];
