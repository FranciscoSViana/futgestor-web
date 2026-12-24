import { EventType } from './event';

/** Item de GET /api/v1/g/{slug}/events/agenda: eventos de hoje em diante, sem custo, para qualquer membro. */
export interface EventAgendaItem {
    id: string;
    type: EventType;
    title: string;
    date: string; // yyyy-MM-dd
    location: string | null;
    notes: string | null;
    participantCount: number;
    participating: boolean;
}
