import { Component, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { EventAgendaItem } from '../../../../core/models/event-agenda';
import { formatDate } from '../../../../core/util/dates';
import { eventTypeLabel } from '../../../../core/util/event-labels';
import { EventApiService } from '../../services/event-api.service';

/** Próximos eventos do grupo, só leitura, para qualquer membro. */
@Component({
    selector: 'app-event-agenda',
    standalone: false,
    styleUrl: './event-agenda.scss',
    templateUrl: './event-agenda.html',
})
export class EventAgendaPage {
    private readonly api = inject(EventApiService);

    protected readonly date = formatDate;
    protected readonly typeLabel = eventTypeLabel;

    protected readonly items = signal<EventAgendaItem[]>([]);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);

    constructor() {
        this.load();
    }

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.agenda().subscribe({
            next: (items) => {
                this.items.set(items);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar a agenda.'));
                this.loading.set(false);
            },
        });
    }
}
