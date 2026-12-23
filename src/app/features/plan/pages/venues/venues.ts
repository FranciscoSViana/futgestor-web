import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { Venue } from '../../../../core/models/plan';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatMoney, formatMonth, parseMoney } from '../../../../core/util/money';
import { currentMonth, isMonth, moneyValidator } from '../../../../core/util/validators';
import { VenueApiService } from '../../services/venue-api.service';

type PanelKind = 'rename' | 'rent';

/** Quadras e valor da locação. Todos leem; só o gestor altera. */
@Component({
    selector: 'app-venues',
    standalone: false,
    styleUrl: './venues.scss',
    templateUrl: './venues.html',
})
export class Venues {
    private readonly api = inject(VenueApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly isManager = inject(GroupSessionService).isManager;
    protected readonly money = formatMoney;
    protected readonly month = formatMonth;

    protected readonly items = signal<Venue[]>([]);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly saving = signal(false);
    protected readonly panel = signal<{ id: string; kind: PanelKind } | null>(null);
    protected readonly panelError = signal<string | null>(null);

    protected readonly createForm = this.formBuilder.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
        rent: ['', [Validators.required, moneyValidator]],
        effectiveFrom: [''],
    });

    protected readonly panelForm = this.formBuilder.group({
        name: [''],
        rent: [''],
        month: [''],
    });

    constructor() {
        this.load();
    }

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.list().subscribe({
            next: (items) => {
                this.items.set(items);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar as quadras.'));
                this.loading.set(false);
            },
        });
    }

    protected create(): void {
        if (this.saving()) {
            return;
        }
        const value = this.createForm.getRawValue();
        const rent = parseMoney(value.rent);
        const from = value.effectiveFrom.trim();
        if (this.createForm.invalid || rent === null || (from !== '' && !isMonth(from))) {
            this.createForm.markAllAsTouched();
            return;
        }
        this.saving.set(true);
        this.error.set(null);
        this.api.create({ name: value.name.trim(), monthlyRent: rent, effectiveFrom: from === '' ? null : from }).subscribe({
            next: (created) => {
                this.items.update((list) => [...list, created]);
                this.createForm.reset({ name: '', rent: '', effectiveFrom: '' });
                this.saving.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível cadastrar a quadra.'));
                this.saving.set(false);
            },
        });
    }

    protected open(item: Venue, kind: PanelKind): void {
        this.panelError.set(null);
        this.panelForm.reset({ name: item.name, rent: '', month: currentMonth() });
        this.panel.set({ id: item.id, kind });
    }

    protected isOpen(item: Venue, kind: PanelKind): boolean {
        const panel = this.panel();
        return panel?.id === item.id && panel.kind === kind;
    }

    protected closePanel(): void {
        this.panel.set(null);
    }

    protected submitPanel(item: Venue): void {
        const panel = this.panel();
        if (!panel || this.saving()) {
            return;
        }
        const value = this.panelForm.getRawValue();
        let call;
        if (panel.kind === 'rename') {
            const name = value.name.trim();
            if (name.length < 2 || name.length > 80) {
                this.panelError.set('Informe o nome (de 2 a 80 caracteres).');
                return;
            }
            call = this.api.rename(item.id, name);
        } else {
            const rent = parseMoney(value.rent);
            if (rent === null || !isMonth(value.month)) {
                this.panelError.set('Informe um valor válido (ex.: 850,00) e o mês em que passa a valer.');
                return;
            }
            call = this.api.changeRent(item.id, value.month, rent);
        }
        this.run(call);
    }

    protected toggleStatus(item: Venue): void {
        if (this.saving()) {
            return;
        }
        this.run(this.api.changeStatus(item.id, item.active ? 'DEACTIVATE' : 'REACTIVATE'), true);
    }

    private run(call: ReturnType<VenueApiService['rename']>, topLevel = false): void {
        this.saving.set(true);
        this.panelError.set(null);
        this.error.set(null);
        call.subscribe({
            next: (updated) => {
                this.items.update((list) => list.map((current) => (current.id === updated.id ? updated : current)));
                this.panel.set(null);
                this.saving.set(false);
            },
            error: (error: unknown) => {
                const message = problemMessage(error, 'Não foi possível salvar.');
                (topLevel ? this.error : this.panelError).set(message);
                this.saving.set(false);
            },
        });
    }
}
