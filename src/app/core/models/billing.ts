export type ChargeStatus = 'OPEN' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';
export type PaymentMethod = 'PIX' | 'CASH' | 'TRANSFER' | 'OTHER';
export type MonthTreatment = 'DEFAULT' | 'PRORATED' | 'FULL' | 'EXEMPT';
export type MonthStatus = 'OPEN' | 'CLOSED';
export type OpeningBalanceType = 'DEBT' | 'CREDIT';

export interface ChargeLine {
    kind: 'MONTHLY_FEE' | 'SURCHARGE' | 'ADJUSTMENT';
    description: string;
    amount: number;
}

/** GET /billing/months/{AAAA-MM}/charges. Datas "yyyy-MM-dd"; month "AAAA-MM". */
export interface Charge {
    id: string;
    memberId: string;
    month: string;
    dueDate: string;
    lines: ChargeLine[];
    total: number;
    paidAmount: number;
    outstanding: number;
    status: ChargeStatus;
    adjustsChargeId: string | null;
}

export interface GenerateResult {
    month: string;
    created: number;
    alreadyIssued: number;
    totalCreated: number;
}

export interface RegenerateResult {
    month: string;
    recalculated: number;
    adjustmentsCreated: number;
    totalAdjustments: number;
    keptAsIs: number;
}

export interface BillingMonth {
    month: string;
    status: MonthStatus;
    changedAt: string | null;
    changedBy: string | null;
    reason: string | null;
}

export interface BillingMonths {
    months: BillingMonth[];
    history: { month: string; action: 'CLOSE' | 'REOPEN'; reason: string | null; performedBy: string; performedAt: string }[];
}

export interface MonthSettingInput {
    treatment: MonthTreatment;
    dueDay: number | null;
    billableDays: number | null;
}

export interface PaymentInput {
    memberId: string;
    chargeId: string | null;
    amount: number;
    occurredOn: string;
    method: PaymentMethod;
    note: string | null;
}

export interface PaymentResult {
    memberId: string;
    chargeId: string | null;
    appliedToCharge: number;
    addedToCredit: number;
    chargeStatus: ChargeStatus | null;
    chargeOutstanding: number | null;
}

export interface StatementCharge {
    id: string;
    month: string;
    dueDate: string;
    total: number;
    paidAmount: number;
    outstanding: number;
    status: ChargeStatus;
    adjustment: boolean;
}

export interface StatementEntry {
    id: string;
    kind: 'PAYMENT' | 'REVERSAL' | 'CREDIT_APPLICATION';
    amount: number;
    signedAmount: number;
    occurredOn: string;
    method: PaymentMethod | null;
    note: string | null;
    chargeId: string | null;
    reversesEntryId: string | null;
}

export interface MemberStatement {
    memberId: string;
    totalCharged: number;
    totalPaid: number;
    totalOutstanding: number;
    creditBalance: number;
    charges: StatementCharge[];
    entries: StatementEntry[];
}

export interface OpeningBalanceInput {
    memberId: string;
    type: OpeningBalanceType;
    amount: number;
    cutoffDate: string;
    note: string | null;
}

export type ExportFormat = 'csv' | 'pdf'; // NOVO

/** Arquivo baixado da API, com o nome que o back sugeriu. */ // NOVO
export interface DownloadedFile { // NOVO
    blob: Blob; // NOVO
    fileName: string; // NOVO
} // NOVO

export interface ImportRowError { // NOVO
    line: number; // NOVO
    code: string; // NOVO
    message: string; // NOVO
} // NOVO

/** Resposta de POST /billing/opening-balances/import (200 válido, 422 com erros por linha). */ // NOVO
export interface ImportOpeningBalancesResult { // NOVO
    valid: boolean; // NOVO
    confirmed: boolean; // NOVO
    fileSha256: string; // NOVO
    rows: number; // NOVO
    skipped: number; // NOVO
    debtCount: number; // NOVO
    creditCount: number; // NOVO
    totalDebt: number; // NOVO
    totalCredit: number; // NOVO
    errors: ImportRowError[]; // NOVO
} // NOVO
