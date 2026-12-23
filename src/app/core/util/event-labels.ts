import { EventType } from '../models/event';

export const EVENT_TYPES: { value: EventType; label: string }[] = [
    { value: 'BARBECUE', label: 'Churrasco' },
    { value: 'MATCH', label: 'Jogo' },
    { value: 'SOCIAL', label: 'Confraternização' },
    { value: 'OTHER', label: 'Outro' },
];

export function eventTypeLabel(type: EventType): string {
    return EVENT_TYPES.find((item) => item.value === type)?.label ?? type;
}
