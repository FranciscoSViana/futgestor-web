export type EventType = 'BARBECUE' | 'MATCH' | 'SOCIAL' | 'OTHER';

/** Item de GET /api/v1/g/{slug}/events. */
export interface EventSummary {
    id: string;
    type: EventType;
    title: string;
    date: string; // yyyy-MM-dd
    totalCost: number;
    participantCount: number;
}

export interface EventParticipant {
    memberId: string;
    memberName: string;
    weight: number;
}

/** Resposta de GET/POST/PUT de um evento. */
export interface EventDetail {
    id: string;
    type: EventType;
    title: string;
    date: string;
    location: string | null;
    notes: string | null;
    totalCost: number;
    participants: EventParticipant[];
}

/** Corpo de POST e PUT de evento. */
export interface EventInput {
    type: EventType;
    title: string;
    date: string;
    location: string | null;
    notes: string | null;
    totalCost: number;
}

export interface EventParticipantInput {
    memberId: string;
    weight: number;
}

export interface EventShare {
    memberId: string;
    memberName: string;
    weight: number;
    amount: number;
}

/** Resposta de GET /events/{id}/split (prévia, não gera nada). */
export interface EventSplit {
    eventId: string;
    title: string;
    date: string;
    totalCost: number;
    shares: EventShare[];
}

export interface BillEventResult {
    chargesCreated: number;
    totalCharged: number;
}
