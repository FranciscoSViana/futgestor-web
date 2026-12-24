/** GET /billing/reports/delinquency. Datas "yyyy-MM-dd". */
export interface DelinquentMember {
    memberId: string;
    memberName: string;
    overdueCharges: number;
    outstanding: number;
    oldestDueDate: string;
    daysLate: number;
}

export interface DelinquencyReport {
    asOf: string;
    totalOutstanding: number;
    members: DelinquentMember[];
}

/** Um mês de GET /billing/reports/collection; `month` no formato "AAAA-MM". */
export interface CollectionMonth {
    month: string;
    billed: number;
    paid: number;
    outstanding: number;
    chargeCount: number;
    cancelledCount: number;
}

export interface CollectionReport {
    from: string;
    to: string;
    billed: number;
    paid: number;
    outstanding: number;
    months: CollectionMonth[];
}

/** Texto de cobrança de um membro (GET /billing/notifications/messages). */ // NOVO
export interface CollectionMessage { // NOVO
    memberId: string; // NOVO
    memberName: string; // NOVO
    outstanding: number; // NOVO
    text: string; // NOVO
} // NOVO

export interface CollectionMessages { // NOVO
    asOf: string; // NOVO
    memberCount: number; // NOVO
    totalOutstanding: number; // NOVO
    individualMessages: CollectionMessage[]; // NOVO
} // NOVO
