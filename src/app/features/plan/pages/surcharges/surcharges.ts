import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { Member } from '../../../../core/models/member';
import { Surcharge } from '../../../../core/models/plan';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatMoney, formatMonth, parseMoney } from '../../../../core/util/money';
import { currentMonth, isMonth, moneyValidator, monthValidator } from '../../../../core/util/validators';
import { MemberApiService } from '../../../members/services/member-api.service';
import { SurchargeApiService } from '../../services/surcharge-api.service';

type PanelKind = 'amount' | 'deactivate' | 'exempt';

/** Acréscimos do grupo (churrasco, confraternização…). Todos leem; só o gestor altera. */
@Component({
    selector: 'app-surcharges',
    standalone: false,
    styleUrl: './surcharges.scss',
    templateUrl: './surcharges.html',
})
export class Surcharges {
    private readonly api = inject(SurchargeApiService);
    private readonly memberApi = inject(MemberApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly isManager = inject(GroupSessionService).isManager;
    protected readonly money = formatMoney;
    protected readonly month = formatMonth;

    protected readonly items = signal<Surcharge[]>([]);
    protected readonly members = signal<Member[]>([]);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly saving = signal(false);

    protected readonly panel = signal<{ id: string; kind: PanelKind } | null>(null);
    protected readonly panelError = signal<string | null>(null);

    private readonly names = computed(() => new Map(this.members().map((member) => [member.id, member.fullName])));
    protected readonly selectable = computed(() => this.members().filter((member) => member.status !== 'INACTIVE'));

    protected readonly createForm = this.formBuilder.group({
        name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
        amount: ['', [Validators.required, moneyValidator]],
        firstMonth: [currentMonth(), [Validators.required, monthValidator]],
        recurring: [false],
    });

    protected readonly panelForm = this.formBuilder.group({
        amount: [''],
        month: [''],
        memberId: [''],
        action: ['EXEMPT' as 'EXEMPT' | 'REMOVE'],
    });

    constructor() {
        this.load();
        this.memberApi.list().subscribe({ next: (members) => this.members.set(members), error: () => undefined });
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
                this.error.set(problemMessage(error, 'Não foi possível carregar os acréscimos.'));
                this.loading.set(false);
            },
        });
    }

    protected memberNames(ids: string[]): string {
        const names = this.names();
        return ids.map((id) => names.get(id) ?? 'Membro removido').join(', ');
    }

    protected create(): void {
        if (this.saving()) {
            return;
        }
        const value = this.createForm.getRawValue();
        const amount = parseMoney(value.amount);
        if (this.createForm.invalid || amount === null) {
            this.createForm.markAllAsTouched();
            return;
        }
        this.saving.set(true);
        this.error.set(null);
        this.api
            .create({ name: value.name.trim(), amount, firstMonth: value.firstMonth, recurring: value.recurring })
            .subscribe({
                next: (created) => {
                    this.items.update((list) => [created, ...list]);
                    this.createForm.reset({ name: '', amount: '', firstMonth: currentMonth(), recurring: false });
                    this.saving.set(false);
                },
                error: (error: unknown) => {
                    this.error.set(problemMessage(error, 'Não foi possível criar o acréscimo.'));
                    this.saving.set(false);
                },
            });
    }

    protected open(item: Surcharge, kind: PanelKind): void {
        this.panelError.set(null);
        this.panelForm.reset({ amount: '', month: currentMonth(), memberId: '', action: 'EXEMPT' });
        this.panel.set({ id: item.id, kind });
    }

    protected isOpen(item: Surcharge, kind: PanelKind): boolean {
        const panel = this.panel();
        return panel?.id === item.id && panel.kind === kind;
    }

    protected closePanel(): void {
        this.panel.set(null);
    }

    protected submitPanel(item: Surcharge): void {
        const panel = this.panel();
        if (!panel || this.saving()) {
            return;
        }
        const value = this.panelForm.getRawValue();
        let call;
        if (panel.kind === 'amount') {
            const amount = parseMoney(value.amount);
            if (amount === null || !isMonth(value.month)) {
                this.panelError.set('Informe um valor válido (ex.: 35,00) e o mês em que passa a valer.');
                return;
            }
            call = this.api.adjustAmount(item.id, value.month, amount);
        } else if (panel.kind === 'deactivate') {
            if (!isMonth(value.month)) {
                this.panelError.set('Informe o mês a partir do qual deixa de ser cobrado.');
                return;
            }
            call = this.api.deactivate(item.id, value.month);
        } else {
            if (value.memberId === '') {
                this.panelError.set('Escolha o membro.');
                return;
            }
            call = this.api.changeExemption(item.id, value.memberId, value.action);
        }
        this.saving.set(true);
        this.panelError.set(null);
        call.subscribe({
            next: (updated) => {
                this.items.update((list) => list.map((current) => (current.id === updated.id ? updated : current)));
                this.panel.set(null);
                this.saving.set(false);
            },
            error: (error: unknown) => {
                this.panelError.set(problemMessage(error, 'Não foi possível salvar.'));
                this.saving.set(false);
            },
        });
    }
}
