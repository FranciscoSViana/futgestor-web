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
