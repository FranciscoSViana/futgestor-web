import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { problemMessage } from '../../../../core/http/problem-message';
import { BillingMonth, Charge, ExportFormat, MonthTreatment, PaymentMethod } from '../../../../core/models/billing';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { chargeBadge, chargeStatusLabel, PAYMENT_METHODS } from '../../../../core/util/billing-labels';
import { formatDate, isIsoDate, moneyInput, today } from '../../../../core/util/dates';
import { formatMoney, formatMonth, parseMoney } from '../../../../core/util/money';
import { currentMonth, isMonth } from '../../../../core/util/validators';
import { MemberApiService } from '../../../members/services/member-api.service';
import { BillingApiService } from '../../services/billing-api.service';
import { saveBlob } from '../../../../core/util/download';

type ChargePanel = 'pay' | 'setting' | 'cancel';
type MonthPanel = 'regenerate' | 'close' | 'reopen' | 'dueDay';

const TREATMENTS: { value: MonthTreatment; label: string }[] = [
    { value: 'DEFAULT', label: 'Padrão do grupo' },
    { value: 'PRORATED', label: 'Proporcional' },
    { value: 'FULL', label: 'Mês cheio' },
    { value: 'EXEMPT', label: 'Isento neste mês' },
];

/** Cobranças de um mês. Gestor vê todas e opera; membro vê só as suas, sem ações. */
@Component({
    selector: 'app-billing-month',
    standalone: false,
    styleUrl: './billing-month.scss',
    templateUrl: './billing-month.html',
})
export class BillingMonthPage {
    private readonly api = inject(BillingApiService);
    private readonly memberApi = inject(MemberApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly isManager = inject(GroupSessionService).isManager;
    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;
    protected readonly statusLabel = chargeStatusLabel;
    protected readonly badge = chargeBadge;
    protected readonly treatments = TREATMENTS;
    protected readonly methods = PAYMENT_METHODS;

    protected readonly month = signal(currentMonth());
    protected readonly charges = signal<Charge[]>([]);
    protected readonly members = signal<Member[]>([]);
    protected readonly months = signal<BillingMonth[]>([]);
    protected readonly myMemberId = signal<string | null>(null);
    protected readonly notLinked = signal(false);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly notice = signal<string | null>(null);
    protected readonly saving = signal(false);
    protected readonly exporting = signal(false); // NOVO

    protected readonly chargePanel = signal<{ id: string; kind: ChargePanel } | null>(null);
    protected readonly monthPanel = signal<MonthPanel | null>(null);
    protected readonly panelError = signal<string | null>(null);

    private readonly names = computed(() => new Map(this.members().map((member) => [member.id, member.fullName])));

    protected readonly closed = computed(
        () => this.months().find((item) => item.month === this.month())?.status === 'CLOSED',
    );

    /** O back já devolve só o que a pessoa pode ver: gestor, todas; membro, só as dele. */ // NOVO
    protected readonly visible = computed(() => this.charges()); // NOVO

    protected readonly totals = computed(() => {
        const live = this.visible().filter((charge) => charge.status !== 'CANCELLED');
        const sum = (pick: (charge: Charge) => number) => live.reduce((acc, charge) => acc + pick(charge), 0);
        return { total: sum((c) => c.total), paid: sum((c) => c.paidAmount), outstanding: sum((c) => c.outstanding) };
    });

    protected readonly payForm = this.formBuilder.group({
        amount: [''],
        occurredOn: [today()],
        method: ['PIX' as PaymentMethod],
        note: ['', [Validators.maxLength(200)]],
    });

    protected readonly settingForm = this.formBuilder.group({
        treatment: ['DEFAULT' as MonthTreatment],
        dueDay: [''],
        billableDays: [''],
    });

    protected readonly regenerateForm = this.formBuilder.group({
        chargeDifference: [true],
        adjustmentDueDate: [''],
    });

    protected readonly reasonForm = this.formBuilder.group({ reason: [''] });
    protected readonly dueDayForm = this.formBuilder.group({ dueDay: ['10'] });

    constructor() {
        if (this.isManager()) {
            this.memberApi.list().subscribe({ next: (members) => this.members.set(members), error: () => undefined });
            this.loadMonths();
            this.loadCharges();
        } else {
            this.api.myMember().subscribe({
                next: (member) => {
                    this.myMemberId.set(member.id);
                    this.loadCharges();
                },
                error: () => {
                    this.notLinked.set(true);
                    this.loading.set(false);
                },
            });
        }
    }

    /** Baixa as cobranças do mês em CSV ou PDF (gestor). */ // NOVO
    protected exportMonth(format: ExportFormat): void { // NOVO
        if (this.exporting()) { // NOVO
            return; // NOVO
        } // NOVO
        this.exporting.set(true); // NOVO
        this.error.set(null); // NOVO
        this.api.exportMonth(this.month(), format).subscribe({ // NOVO
            next: (file) => { // NOVO
                saveBlob(file.blob, file.fileName); // NOVO
                this.exporting.set(false); // NOVO
            }, // NOVO
            error: (error: unknown) => { // NOVO
                this.error.set(problemMessage(error, 'Não foi possível exportar o mês.')); // NOVO
                this.exporting.set(false); // NOVO
            }, // NOVO
        }); // NOVO
    } // NOVO

    protected nameOf(memberId: string): string {
        return this.names().get(memberId) ?? (memberId === this.myMemberId() ? 'Você' : 'Membro');
    }

    protected setMonth(value: string): void {
        if (!isMonth(value) || value === this.month()) {
            return;
        }
        this.month.set(value);
        this.closePanels();
        this.notice.set(null);
        this.loadCharges();
    }

    protected loadCharges(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.listCharges(this.month()).subscribe({
            next: (charges) => {
                this.charges.set(charges);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.charges.set([]);
                this.error.set(problemMessage(error, 'Não foi possível carregar as cobranças.'));
                this.loading.set(false);
            },
        });
    }

    private loadMonths(): void {
        this.api.listMonths().subscribe({ next: (data) => this.months.set(data.months), error: () => undefined });
    }

    private closePanels(): void {
        this.chargePanel.set(null);
        this.monthPanel.set(null);
        this.panelError.set(null);
    }

    // ---- ações do mês (gestor) ----

    protected generate(): void {
        this.run(this.api.generate(this.month()), (result) => {
            this.notice.set(
                `${result.created} cobrança(s) criada(s), ${result.alreadyIssued} já existia(m). Total criado: ${formatMoney(result.totalCreated)}.`,
            );
            this.loadCharges();
        }, true);
    }

    protected openMonthPanel(kind: MonthPanel): void {
        this.closePanels();
        this.reasonForm.reset({ reason: '' });
        this.regenerateForm.reset({ chargeDifference: true, adjustmentDueDate: '' });
        this.monthPanel.set(kind);
    }

    protected submitMonthPanel(): void {
        const kind = this.monthPanel();
        if (!kind || this.saving()) {
            return;
        }
        const month = this.month();
        if (kind === 'regenerate') {
            const { chargeDifference, adjustmentDueDate } = this.regenerateForm.getRawValue();
            const due = adjustmentDueDate.trim();
            if (due !== '' && !isIsoDate(due)) {
                this.panelError.set('Informe uma data de vencimento válida.');
                return;
            }
            this.run(this.api.regenerate(month, chargeDifference, due === '' ? null : due), (result) => {
                this.notice.set(
                    `${result.recalculated} recalculada(s), ${result.adjustmentsCreated} ajuste(s) criado(s) ` +
                    `(${formatMoney(result.totalAdjustments)}), ${result.keptAsIs} mantida(s).`,
                );
                this.monthPanel.set(null);
                this.loadCharges();
            });
        } else if (kind === 'close') {
            const reason = this.reasonForm.controls.reason.value.trim();
            this.run(this.api.closeMonth(month, reason === '' ? null : reason), () => {
                this.notice.set(`Mês ${formatMonth(month)} fechado.`);
                this.monthPanel.set(null);
                this.loadMonths();
            });
        } else if (kind === 'reopen') {
            const reason = this.reasonForm.controls.reason.value.trim();
            if (reason.length < 5) {
                this.panelError.set('Informe o motivo (mínimo de 5 caracteres).');
                return;
            }
            this.run(this.api.reopenMonth(month, reason), () => {
                this.notice.set(`Mês ${formatMonth(month)} reaberto.`);
                this.monthPanel.set(null);
                this.loadMonths();
            });
        } else {
            const day = Number(this.dueDayForm.controls.dueDay.value);
            if (!Number.isInteger(day) || day < 1 || day > 28) {
                this.panelError.set('Informe um dia de 1 a 28.');
                return;
            }
            this.run(this.api.updateDueDay(day), () => {
                this.notice.set(`Vencimento padrão: dia ${day}. Vale para as próximas cobranças geradas.`);
                this.monthPanel.set(null);
            });
        }
    }

    // ---- ações por cobrança (gestor) ----

    protected openChargePanel(charge: Charge, kind: ChargePanel): void {
        this.closePanels();
        this.notice.set(null);
        this.payForm.reset({ amount: moneyInput(charge.outstanding), occurredOn: today(), method: 'PIX', note: '' });
        this.settingForm.reset({ treatment: 'DEFAULT', dueDay: '', billableDays: '' });
        this.chargePanel.set({ id: charge.id, kind });
    }

    protected isChargePanel(charge: Charge, kind: ChargePanel): boolean {
        const panel = this.chargePanel();
        return panel?.id === charge.id && panel.kind === kind;
    }

    protected canPay(charge: Charge): boolean {
        return charge.status === 'OPEN' || charge.status === 'PARTIALLY_PAID';
    }

    protected submitChargePanel(charge: Charge): void {
        const panel = this.chargePanel();
        if (!panel || this.saving()) {
            return;
        }
        if (panel.kind === 'pay') {
            const value = this.payForm.getRawValue();
            const amount = parseMoney(value.amount);
            if (amount === null || !isIsoDate(value.occurredOn)) {
                this.panelError.set('Informe um valor válido (ex.: 70,00) e a data do pagamento.');
                return;
            }
            if (value.note.length > 200) {
                this.panelError.set('A observação deve ter no máximo 200 caracteres.');
                return;
            }
            this.run(
                this.api.recordPayment({
                    memberId: charge.memberId,
                    chargeId: charge.id,
                    amount,
                    occurredOn: value.occurredOn,
                    method: value.method,
                    note: value.note.trim() === '' ? null : value.note.trim(),
                }),
                (result) => {
                    const extra = result.addedToCredit > 0 ? ` ${formatMoney(result.addedToCredit)} viraram crédito.` : '';
                    this.notice.set(`Pagamento de ${formatMoney(result.appliedToCharge)} registrado.${extra}`);
                    this.chargePanel.set(null);
                    this.loadCharges();
                },
            );
        } else if (panel.kind === 'cancel') {
            this.run(this.api.cancelCharge(charge.id), () => {
                this.notice.set('Cobrança cancelada.');
                this.chargePanel.set(null);
                this.loadCharges();
            });
        } else {
            const value = this.settingForm.getRawValue();
            const dueDay = value.dueDay.trim() === '' ? null : Number(value.dueDay);
            const days = value.billableDays.trim() === '' ? null : Number(value.billableDays);
            if ((dueDay !== null && !(Number.isInteger(dueDay) && dueDay >= 1 && dueDay <= 28)) ||
                (days !== null && !(Number.isInteger(days) && days >= 1 && days <= 31))) {
                this.panelError.set('Vencimento: dia de 1 a 28. Dias cobrados: de 1 a 31.');
                return;
            }
            this.run(
                this.api.setMemberSetting(this.month(), charge.memberId, { treatment: value.treatment, dueDay, billableDays: days }),
                () => {
                    this.notice.set('Ajuste salvo. Use "Recalcular mês" para aplicar às cobranças já geradas.');
                    this.chargePanel.set(null);
                },
            );
        }
    }

    protected closeChargePanel(): void {
        this.chargePanel.set(null);
        this.panelError.set(null);
    }

    private run<T>(call: Observable<T>, onSuccess: (result: T) => void, topLevel = false): void {
        this.saving.set(true);
        this.panelError.set(null);
        this.error.set(null);
        call.subscribe({
            next: (result) => {
                this.saving.set(false);
                onSuccess(result);
            },
            error: (error: unknown) => {
                const message = problemMessage(error, 'Não foi possível concluir a operação.');
                (topLevel ? this.error : this.panelError).set(message);
                this.saving.set(false);
            },
        });
    }
}
