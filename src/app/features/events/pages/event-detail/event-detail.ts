import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router'; // NOVO
import { forkJoin } from 'rxjs';
import { problemMessage } from '../../../../core/http/problem-message';
import { BillEventResult, EventDetail, EventInput, EventSplit } from '../../../../core/models/event';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatDate } from '../../../../core/util/dates';
import { eventTypeLabel } from '../../../../core/util/event-labels';
import { formatMoney, formatMonth } from '../../../../core/util/money';
import { formatWeight, parseWeight } from '../../../../core/util/weight';
import { MemberApiService } from '../../../members/services/member-api.service';
import { EventApiService } from '../../services/event-api.service';

interface Row {
    memberId: string;
    name: string;
    inactive: boolean;
    included: boolean;
    weight: string; // texto digitado ("1,00")
}

/** Um evento: dados, participantes com peso, prévia do rateio e geração das cobranças. Só gestor. */
@Component({
    selector: 'app-event-detail',
    standalone: false,
    styleUrl: './event-detail.scss',
    templateUrl: './event-detail.html',
})
export class EventDetailPage {
    private readonly api = inject(EventApiService);
    private readonly membersApi = inject(MemberApiService);
    private readonly session = inject(GroupSessionService);
    private readonly route = inject(ActivatedRoute); // NOVO
    private readonly router = inject(Router); // NOVO
    private readonly eventId = this.route.snapshot.paramMap.get('eventId') ?? ''; // NOVO

    protected readonly slug = computed(() => this.session.current()?.groupSlug ?? '');
    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;
    protected readonly typeLabel = eventTypeLabel;
    protected readonly weightLabel = formatWeight;

    protected readonly event = signal<EventDetail | null>(null);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);

    protected readonly editing = signal(false);
    protected readonly savingEvent = signal(false);
    protected readonly eventError = signal<string | null>(null);

    protected readonly rows = signal<Row[]>([]);
    protected readonly dirty = signal(false);
    protected readonly savingParticipants = signal(false);
    protected readonly participantsError = signal<string | null>(null);
    protected readonly participantsSaved = signal(false);

    protected readonly split = signal<EventSplit | null>(null);
    protected readonly loadingSplit = signal(false);
    protected readonly splitError = signal<string | null>(null);

    protected readonly confirmingBill = signal(false);
    protected readonly billing = signal(false);
    protected readonly billError = signal<string | null>(null);
    protected readonly billed = signal<BillEventResult | null>(null);

    protected readonly confirmingDelete = signal(false); // NOVO
    protected readonly deleting = signal(false); // NOVO
    protected readonly deleteError = signal<string | null>(null); // NOVO

    protected readonly includedCount = computed(() => this.rows().filter((row) => row.included).length);
    protected readonly splitTotal = computed(() =>
        Math.round((this.split()?.shares ?? []).reduce((sum, share) => sum + share.amount * 100, 0)) / 100,
    );

    private members: Member[] = [];

    constructor() {
        forkJoin({ event: this.api.get(this.eventId), members: this.membersApi.list() }).subscribe({
            next: ({ event, members }) => {
                this.members = members;
                this.event.set(event);
                this.buildRows(event);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar o evento.'));
                this.loading.set(false);
            },
        });
    }

    // ---- dados do evento ----

    protected startEdit(): void {
        this.eventError.set(null);
        this.editing.set(true);
    }

    protected cancelEdit(): void {
        this.editing.set(false);
    }

    protected saveEvent(input: EventInput): void {
        if (this.savingEvent()) {
            return;
        }
        this.savingEvent.set(true);
        this.eventError.set(null);
        this.api.update(this.eventId, input).subscribe({
            next: (updated) => {
                this.event.set(updated);
                this.split.set(null);
                this.confirmingBill.set(false);
                this.editing.set(false);
                this.savingEvent.set(false);
            },
            error: (error: unknown) => {
                this.eventError.set(problemMessage(error, 'Não foi possível salvar o evento.'));
                this.savingEvent.set(false);
            },
        });
    }

    // ---- participantes ----

    protected toggle(memberId: string, event: Event): void {
        const checked = (event.target as HTMLInputElement).checked;
        this.patchRow(memberId, { included: checked });
    }

    protected setWeight(memberId: string, event: Event): void {
        this.patchRow(memberId, { weight: (event.target as HTMLInputElement).value });
    }

    protected selectAllActive(): void {
        this.rows.update((rows) => rows.map((row) => (row.inactive ? row : { ...row, included: true })));
        this.markDirty();
    }

    protected clearAll(): void {
        this.rows.update((rows) => rows.map((row) => ({ ...row, included: false })));
        this.markDirty();
    }

    protected saveParticipants(): void {
        if (this.savingParticipants()) {
            return;
        }
        const participants = [];
        for (const row of this.rows().filter((item) => item.included)) {
            const weight = parseWeight(row.weight);
            if (weight === null) {
                this.participantsError.set(`Peso inválido para ${row.name}. Use de 0 a 10, até 2 casas (0 = isento).`);
                return;
            }
            participants.push({ memberId: row.memberId, weight });
        }
        this.savingParticipants.set(true);
        this.participantsError.set(null);
        this.api.setParticipants(this.eventId, participants).subscribe({
            next: (updated) => {
                this.event.set(updated);
                this.buildRows(updated);
                this.split.set(null);
                this.confirmingBill.set(false);
                this.participantsSaved.set(true);
                this.savingParticipants.set(false);
            },
            error: (error: unknown) => {
                this.participantsError.set(problemMessage(error, 'Não foi possível salvar os participantes.'));
                this.savingParticipants.set(false);
            },
        });
    }

    // ---- rateio e cobrança ----

    protected previewSplit(): void {
        if (this.loadingSplit()) {
            return;
        }
        this.loadingSplit.set(true);
        this.splitError.set(null);
        this.confirmingBill.set(false);
        this.api.split(this.eventId).subscribe({
            next: (split) => {
                this.split.set(split);
                this.loadingSplit.set(false);
            },
            error: (error: unknown) => {
                this.split.set(null);
                this.splitError.set(problemMessage(error, 'Não foi possível calcular o rateio.'));
                this.loadingSplit.set(false);
            },
        });
    }

    protected askBill(): void {
        this.billError.set(null);
        this.confirmingBill.set(true);
    }

    protected cancelBill(): void {
        this.confirmingBill.set(false);
    }

    protected bill(): void {
        if (this.billing()) {
            return;
        }
        this.billing.set(true);
        this.billError.set(null);
        this.api.bill(this.eventId).subscribe({
            next: (result) => {
                this.billed.set(result);
                this.confirmingBill.set(false);
                this.billing.set(false);
            },
            error: (error: unknown) => {
                this.billError.set(problemMessage(error, 'Não foi possível gerar as cobranças.'));
                this.billing.set(false);
            },
        });
    }

    protected askDelete(): void { // NOVO
        this.deleteError.set(null); // NOVO
        this.confirmingDelete.set(true); // NOVO
    } // NOVO

    protected cancelDelete(): void { // NOVO
        this.confirmingDelete.set(false); // NOVO
    } // NOVO

    protected deleteEvent(): void { // NOVO
        if (this.deleting()) { // NOVO
            return; // NOVO
        } // NOVO
        this.deleting.set(true); // NOVO
        this.deleteError.set(null); // NOVO
        this.api.delete(this.eventId).subscribe({ // NOVO
            next: () => { // NOVO
                void this.router.navigate(['..'], { relativeTo: this.route }); // NOVO
            }, // NOVO
            error: (error: unknown) => { // NOVO
                this.deleteError.set(problemMessage(error, 'Não foi possível excluir o evento.')); // NOVO
                this.deleting.set(false); // NOVO
            }, // NOVO
        }); // NOVO
    } // NOVO

    // ---- internos ----

    private buildRows(event: EventDetail): void {
        const byMember = new Map(event.participants.map((p) => [p.memberId, p]));
        const rows: Row[] = this.members
            .filter((member) => member.status !== 'INACTIVE' || byMember.has(member.id))
            .map((member) => {
                const participant = byMember.get(member.id);
                return {
                    memberId: member.id,
                    name: member.fullName,
                    inactive: member.status === 'INACTIVE',
                    included: participant !== undefined,
                    weight: formatWeight(participant?.weight ?? 1),
                };
            })
            .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        this.rows.set(rows);
        this.dirty.set(false);
    }

    private patchRow(memberId: string, patch: Partial<Row>): void {
        this.rows.update((rows) => rows.map((row) => (row.memberId === memberId ? { ...row, ...patch } : row)));
        this.markDirty();
    }

    private markDirty(): void {
        this.dirty.set(true);
        this.participantsSaved.set(false);
        this.participantsError.set(null);
        this.split.set(null);
        this.confirmingBill.set(false);
    }
}
