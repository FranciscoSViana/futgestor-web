import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { MemberStatement } from '../../../../core/models/billing';
import {
    chargeBadge,
    chargeStatusLabel,
    entryKindLabel,
    paymentMethodLabel,
} from '../../../../core/util/billing-labels';
import { formatDate } from '../../../../core/util/dates';
import { formatMoney, formatMonth } from '../../../../core/util/money';
import { BillingApiService } from '../../services/billing-api.service';

/** Extrato do próprio membro, só leitura. */
@Component({
    selector: 'app-my-statement',
    standalone: false,
    styleUrl: './my-statement.scss',
    templateUrl: './my-statement.html',
})
export class MyStatementPage {
    private readonly api = inject(BillingApiService);

    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;
    protected readonly statusLabel = chargeStatusLabel;
    protected readonly badge = chargeBadge;
    protected readonly kindLabel = entryKindLabel;
    protected readonly methodLabel = paymentMethodLabel;

    protected readonly statement = signal<MemberStatement | null>(null);
    protected readonly loading = signal(true);
    protected readonly notLinked = signal(false);
    protected readonly error = signal<string | null>(null);

    constructor() {
        this.api.myStatement().subscribe({
            next: (statement) => {
                this.statement.set(statement);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                const code = error instanceof HttpErrorResponse ? (error.error as { code?: string } | null)?.code : null;
                if (code === 'MEMBER_NOT_LINKED') {
                    this.notLinked.set(true);
                } else {
                    this.error.set(problemMessage(error, 'Não foi possível carregar o seu extrato.'));
                }
                this.loading.set(false);
            },
        });
    }
}
