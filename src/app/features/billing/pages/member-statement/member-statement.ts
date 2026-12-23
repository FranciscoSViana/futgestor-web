import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { problemMessage } from '../../../../core/http/problem-message';
import { ExportFormat, MemberStatement, OpeningBalanceType, PaymentMethod, StatementEntry } from '../../../../core/models/billing';
import {
    chargeBadge,
    chargeStatusLabel,
    entryKindLabel,
    PAYMENT_METHODS,
    paymentMethodLabel,
} from '../../../../core/util/billing-labels';
import { formatDate, isIsoDate, today } from '../../../../core/util/dates';
import { formatMoney, formatMonth, parseMoney } from '../../../../core/util/money';
import { MemberApiService } from '../../../members/services/member-api.service';
import { BillingApiService } from '../../services/billing-api.service';
import { saveBlob } from '../../../../core/util/download';

/** Extrato de um membro (só gestor): cobranças, lançamentos, estorno, crédito avulso e saldo inicial. */
@Component({
    selector: 'app-member-statement',
    standalone: false,
    styleUrl: './member-statement.scss',
    templateUrl: './member-statement.html',
})
export class MemberStatementPage {
    private readonly api = inject(BillingApiService);
    private readonly memberApi = inject(MemberApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly memberId = inject(ActivatedRoute).snapshot.paramMap.get('memberId') ?? '';
    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;
    protected readonly statusLabel = chargeStatusLabel;
    protected readonly badge = chargeBadge;
    protected readonly kindLabel = entryKindLabel;
    protected readonly methodLabel = paymentMethodLabel;
    protected readonly methods = PAYMENT_METHODS;

    protected readonly memberName = signal('Membro');
    protected readonly statement = signal<MemberStatement | null>(null);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly notice = signal<string | null>(null);
    protected readonly saving = signal(false);
    protected readonly exporting = signal(false); // NOVO
    protected readonly formError = signal<string | null>(null);
    protected readonly reversing = signal<string | null>(null);
    protected readonly reverseError = signal<string | null>(null);

    /** Lançamentos de pagamento que ainda não foram estornados. */
    protected readonly reversible = computed(() => {
        const entries = this.statement()?.entries ?? [];
        const reversed = new Set(entries.map((entry) => entry.reversesEntryId).filter((id) => id !== null));
        return new Set(entries.filter((entry) => entry.kind === 'PAYMENT' && !reversed.has(entry.id)).map((entry) => entry.id));
    });

    protected readonly creditForm = this.formBuilder.group({
        amount: [''],
        occurredOn: [today()],
        method: ['PIX' as PaymentMethod],
        note: ['', [Validators.maxLength(200)]],
    });

    protected readonly openingForm = this.formBuilder.group({
        type: ['DEBT' as OpeningBalanceType],
        amount: [''],
        cutoffDate: [''],
        note: ['', [Validators.maxLength(120)]],
    });

    protected readonly reverseForm = this.formBuilder.group({
        occurredOn: [''],
        note: ['', [Validators.maxLength(200)]],
    });

    constructor() {
        this.memberApi.get(this.memberId).subscribe({
            next: (member) => this.memberName.set(member.fullName),
            error: () => undefined,
        });
        this.load();
    }

    /** Baixa o extrato do membro em CSV ou PDF. */ // NOVO
    protected exportStatement(format: ExportFormat): void { // NOVO
        if (this.exporting()) { // NOVO
            return; // NOVO
        } // NOVO
        this.exporting.set(true); // NOVO
        this.error.set(null); // NOVO
        this.api.exportStatement(this.memberId, format).subscribe({ // NOVO
            next: (file) => { // NOVO
                saveBlob(file.blob, file.fileName); // NOVO
                this.exporting.set(false); // NOVO
            }, // NOVO
            error: (error: unknown) => { // NOVO
                this.error.set(problemMessage(error, 'Não foi possível exportar o extrato.')); // NOVO
                this.exporting.set(false); // NOVO
            }, // NOVO
        }); // NOVO
    } // NOVO

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        this.api.statement(this.memberId).subscribe({
            next: (statement) => {
                this.statement.set(statement);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar o extrato.'));
                this.loading.set(false);
            },
        });
    }

    protected entryAmount(entry: StatementEntry): string {
        return formatMoney(entry.signedAmount);
    }

    protected addCredit(): void {
        const value = this.creditForm.getRawValue();
        const amount = parseMoney(value.amount);
        if (amount === null || !isIsoDate(value.occurredOn)) {
            this.formError.set('Informe um valor válido (ex.: 70,00) e a data.');
            return;
        }
        this.run(
            this.api.recordPayment({
                memberId: this.memberId,
                chargeId: null,
                amount,
                occurredOn: value.occurredOn,
                method: value.method,
                note: value.note.trim() === '' ? null : value.note.trim(),
            }),
            () => {
                this.notice.set(`Crédito de ${formatMoney(amount)} registrado.`);
                this.creditForm.reset({ amount: '', occurredOn: today(), method: 'PIX', note: '' });
            },
        );
    }

    protected setOpening(): void {
        const value = this.openingForm.getRawValue();
        const amount = parseMoney(value.amount);
        if (amount === null || !isIsoDate(value.cutoffDate) || !value.cutoffDate.endsWith('-01')) {
            this.formError.set('Informe o valor e a data de corte, que deve ser o dia 1 de um mês.');
            return;
        }
        this.run(
            this.api.setOpeningBalance({
                memberId: this.memberId,
                type: value.type,
                amount,
                cutoffDate: value.cutoffDate,
                note: value.note.trim() === '' ? null : value.note.trim(),
            }),
            () => {
                this.notice.set(`Saldo inicial (${value.type === 'DEBT' ? 'dívida' : 'crédito'}) de ${formatMoney(amount)} registrado.`);
                this.openingForm.reset({ type: 'DEBT', amount: '', cutoffDate: '', note: '' });
            },
        );
    }

    protected openReverse(entry: StatementEntry): void {
        this.reverseError.set(null);
        this.reverseForm.reset({ occurredOn: '', note: '' });
        this.reversing.set(entry.id);
    }

    protected closeReverse(): void {
        this.reversing.set(null);
    }

    protected confirmReverse(entry: StatementEntry): void {
        if (this.saving()) {
            return;
        }
        const value = this.reverseForm.getRawValue();
        const on = value.occurredOn.trim();
        if (on !== '' && !isIsoDate(on)) {
            this.reverseError.set('Informe uma data válida.');
            return;
        }
        this.saving.set(true);
        this.reverseError.set(null);
        this.api.reverseEntry(entry.id, on === '' ? null : on, value.note.trim() === '' ? null : value.note.trim()).subscribe({
            next: () => {
                this.saving.set(false);
                this.reversing.set(null);
                this.notice.set('Lançamento estornado. O valor original continua visível no extrato.');
                this.load();
            },
            error: (error: unknown) => {
                this.reverseError.set(problemMessage(error, 'Não foi possível estornar.'));
                this.saving.set(false);
            },
        });
    }

    private run(call: Observable<unknown>, onSuccess: () => void): void {
        if (this.saving()) {
            return;
        }
        this.saving.set(true);
        this.formError.set(null);
        this.notice.set(null);
        call.subscribe({
            next: () => {
                this.saving.set(false);
                onSuccess();
                this.load();
            },
            error: (error: unknown) => {
                this.formError.set(problemMessage(error, 'Não foi possível salvar.'));
                this.saving.set(false);
            },
        });
    }
}
