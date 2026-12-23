import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { FeePolicy, MidMonthEntryRule, MonthlyFee } from '../../../../core/models/plan';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatMoney, formatMonth, parseMoney } from '../../../../core/util/money';
import { PlanApiService } from '../../services/plan-api.service';

/** Mensalidade (valor vigente, histórico e reajuste) e regras de cobrança do grupo. Membros só leem. */
@Component({
    selector: 'app-plan-overview',
    standalone: false,
    styleUrl: './plan-overview.scss',
    templateUrl: './plan-overview.html',
})
export class PlanOverview {
    private readonly api = inject(PlanApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly isManager = inject(GroupSessionService).isManager;
    protected readonly money = formatMoney;
    protected readonly month = formatMonth;
    protected readonly entryRules: { value: MidMonthEntryRule; label: string }[] = [
        { value: 'PRORATED', label: 'Proporcional aos dias que faltam' },
        { value: 'FULL', label: 'Mês cheio' },
    ];

    protected readonly fee = signal<MonthlyFee | null>(null);
    protected readonly feeError = signal<string | null>(null);
    protected readonly feeSaving = signal(false);
    protected readonly feeSaved = signal(false);

    protected readonly policy = signal<FeePolicy | null>(null);
    protected readonly policyError = signal<string | null>(null);
    protected readonly policySaving = signal(false);
    protected readonly policySaved = signal(false);

    protected readonly feeForm = this.formBuilder.group({
        amount: ['', [Validators.required, (c: { value: string }) => (parseMoney(c.value) === null ? { money: true } : null)]],
        effectiveFrom: [''],
    });

    protected readonly policyForm = this.formBuilder.group({
        goalkeeperExempt: [true],
        onLeaveCharged: [false],
        midMonthEntry: ['PRORATED' as MidMonthEntryRule],
    });

    constructor() {
        this.loadFee();
        this.loadPolicy();
    }

    protected loadFee(): void {
        this.feeError.set(null);
        this.api.getMonthlyFee().subscribe({
            next: (fee) => this.fee.set(fee),
            error: (error: unknown) =>
                this.feeError.set(problemMessage(error, 'Não foi possível carregar a mensalidade.')),
        });
    }

    protected loadPolicy(): void {
        this.policyError.set(null);
        this.api.getFeePolicy().subscribe({
            next: (policy) => {
                this.policy.set(policy);
                this.policyForm.reset(policy);
            },
            error: (error: unknown) =>
                this.policyError.set(problemMessage(error, 'Não foi possível carregar as regras.')),
        });
    }

    protected saveFee(): void {
        if (this.feeSaving()) {
            return;
        }
        const amount = parseMoney(this.feeForm.controls.amount.value);
        if (this.feeForm.invalid || amount === null) {
            this.feeForm.markAllAsTouched();
            return;
        }
        this.feeSaving.set(true);
        this.feeSaved.set(false);
        this.feeError.set(null);
        const from = this.feeForm.controls.effectiveFrom.value.trim();
        this.api.setMonthlyFee(amount, from === '' ? null : from).subscribe({
            next: (fee) => {
                this.fee.set(fee);
                this.feeForm.reset({ amount: '', effectiveFrom: '' });
                this.feeSaving.set(false);
                this.feeSaved.set(true);
            },
            error: (error: unknown) => {
                this.feeError.set(problemMessage(error, 'Não foi possível salvar a mensalidade.'));
                this.feeSaving.set(false);
            },
        });
    }

    protected savePolicy(): void {
        if (this.policySaving()) {
            return;
        }
        this.policySaving.set(true);
        this.policySaved.set(false);
        this.policyError.set(null);
        this.api.updateFeePolicy(this.policyForm.getRawValue()).subscribe({
            next: (policy) => {
                this.policy.set(policy);
                this.policyForm.reset(policy);
                this.policySaving.set(false);
                this.policySaved.set(true);
            },
            error: (error: unknown) => {
                this.policyError.set(problemMessage(error, 'Não foi possível salvar as regras.'));
                this.policySaving.set(false);
            },
        });
    }

    protected entryLabel(rule: MidMonthEntryRule): string {
        return this.entryRules.find((item) => item.value === rule)?.label ?? rule;
    }
}
