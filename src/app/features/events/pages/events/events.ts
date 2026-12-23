import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { problemMessage } from '../../../../core/http/problem-message';
import { EventInput, EventSummary } from '../../../../core/models/event';
import { formatDate } from '../../../../core/util/dates';
import { eventTypeLabel } from '../../../../core/util/event-labels';
import { formatMoney } from '../../../../core/util/money';
import { EventApiService } from '../../services/event-api.service';

/** Lista de eventos do grupo e cadastro de um novo. Só gestor. */
@Component({
    selector: 'app-events',
    standalone: false,
    styleUrl: './events.scss',
    templateUrl: './events.html',
})
export class EventsPage {
    private readonly api = inject(EventApiService);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);

    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly typeLabel = eventTypeLabel;

    protected readonly items = signal<EventSummary[]>([]);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly creating = signal(false);
    protected readonly saving = signal(false);
    protected readonly createError = signal<string | null>(null);

    constructor() {
        this.load();
    }

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.list().subscribe({
            next: (items) => {
                // Mais recentes primeiro.
                this.items.set([...items].sort((a, b) => b.date.localeCompare(a.date)));
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar os eventos.'));
                this.loading.set(false);
            },
        });
    }

    protected startCreate(): void {
        this.createError.set(null);
        this.creating.set(true);
    }

    protected cancelCreate(): void {
        this.creating.set(false);
    }

    protected create(input: EventInput): void {
        if (this.saving()) {
            return;
        }
        this.saving.set(true);
        this.createError.set(null);
        this.api.create(input).subscribe({
            next: (created) => {
                this.saving.set(false);
                void this.router.navigate([created.id], { relativeTo: this.route });
            },
            error: (error: unknown) => {
                this.createError.set(problemMessage(error, 'Não foi possível cadastrar o evento.'));
                this.saving.set(false);
            },
        });
    }
}
