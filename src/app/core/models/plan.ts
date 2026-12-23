export type MidMonthEntryRule = 'PRORATED' | 'FULL';

/** Meses sempre no formato "AAAA-MM". */
export interface MonthlyFeePrice {
    effectiveFrom: string;
    amount: number;
}

/** GET /monthly-fee. currentFee é null enquanto não há mensalidade vigente. */
export interface MonthlyFee {
    currentFee: number | null;
    history: MonthlyFeePrice[];
}

/** GET/PUT /fee-policy. */
export interface FeePolicy {
    goalkeeperExempt: boolean;
    onLeaveCharged: boolean;
    midMonthEntry: MidMonthEntryRule;
}


export interface PricePoint {
    effectiveFrom: string; // AAAA-MM
    amount: number;
}

/** GET /surcharges. Meses em "AAAA-MM". */
export interface Surcharge {
    id: string;
    name: string;
    recurring: boolean;
    firstMonth: string;
    inactiveFrom: string | null;
    deactivated: boolean;
    currentAmount: number | null;
    amountHistory: PricePoint[];
    exemptMembers: string[];
}

export interface SurchargeInput {
    name: string;
    amount: number;
    firstMonth: string;
    recurring: boolean;
}

/** GET /fee-exemptions. */
export interface FeeExemption {
    id: string;
    memberId: string;
    from: string;
    until: string | null;
    reason: string | null;
    activeNow: boolean;
}

export interface FeeExemptionInput {
    memberId: string;
    from: string;
    until: string | null;
    reason: string | null;
}

/** GET /venues. currentRent é null enquanto nenhum valor está vigente. */
export interface Venue {
    id: string;
    name: string;
    active: boolean;
    currentRent: number | null;
    rentHistory: PricePoint[];
}

export interface VenueInput {
    name: string;
    monthlyRent: number;
    effectiveFrom: string | null;
}
