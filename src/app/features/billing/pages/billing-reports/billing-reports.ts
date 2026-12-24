import { Component, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { CollectionReport, DelinquencyReport } from '../../../../core/models/billing-report';
import { formatDate, isIsoDate, today } from '../../../../core/util/dates';
import { saveBlob } from '../../../../core/util/download';
import { formatMoney, formatMonth } from '../../../../core/util/money';
import { currentMonth, isMonth } from '../../../../core/util/validators';
import { BillingReportApiService } from '../../services/billing-report-api.service';

/** "2026-12" menos `back` meses. */
function monthsBefore(month: string, back: number): string {
    const [year, mm] = month.split('-').map(Number);
    const index = year * 12 + (mm - 1) - back;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** Relatórios de cobrança: inadimplência em uma data e arrecadação por mês. Só gestor. */
@Component({
    selector: 'app-billing-reports',
    standalone: false,
    styleUrl: './billing-reports.scss',
    templateUrl: './billing-reports.html',
})
export class BillingReportsPage {
    private readonly api = inject(BillingReportApiService);

    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;

    protected readonly asOf = signal(today());
    protected readonly delinquency = signal<DelinquencyReport | null>(null);
    protected readonly delinquencyLoading = signal(true);
    protected readonly delinquencyError = signal<string | null>(null);
    protected readonly exporting = signal(false);

    protected readonly from = signal(monthsBefore(currentMonth(), 5));
    protected readonly to = signal(currentMonth());
    protected readonly collection = signal<CollectionReport | null>(null);
    protected readonly collectionLoading = signal(true);
    protected readonly collectionError = signal<string | null>(null);

    constructor() {
        this.loadDelinquency();
        this.loadCollection();
    }

    protected setAsOf(value: string): void {
        this.asOf.set(value);
        this.loadDelinquency();
    }

    protected setFrom(value: string): void {
        this.from.set(value);
        this.loadCollection();
    }

    protected setTo(value: string): void {
        this.to.set(value);
        this.loadCollection();
    }

    protected loadDelinquency(): void {
        if (!isIsoDate(this.asOf())) {
            this.delinquencyError.set('Informe uma data válida.');
            this.delinquency.set(null);
            this.delinquencyLoading.set(false);
            return;
        }
        this.delinquencyLoading.set(true);
        this.delinquencyError.set(null);
        this.api.delinquency(this.asOf()).subscribe({
            next: (report) => {
                this.delinquency.set(report);
                this.delinquencyLoading.set(false);
            },
            error: (error: unknown) => {
                this.delinquencyError.set(problemMessage(error, 'Não foi possível carregar a inadimplência.'));
                this.delinquencyLoading.set(false);
            },
        });
    }

    protected exportDelinquency(): void {
        if (this.exporting() || !isIsoDate(this.asOf())) {
            return;
        }
        this.exporting.set(true);
        this.delinquencyError.set(null);
        this.api.exportDelinquency(this.asOf()).subscribe({
            next: (file) => {
                saveBlob(file.blob, file.fileName);
                this.exporting.set(false);
            },
            error: (error: unknown) => {
                this.delinquencyError.set(problemMessage(error, 'Não foi possível exportar.'));
                this.exporting.set(false);
            },
        });
    }

    protected loadCollection(): void {
        const from = this.from();
        const to = this.to();
        if (!isMonth(from) || !isMonth(to)) {
            this.collectionError.set('Informe o mês inicial e o final.');
            this.collection.set(null);
            this.collectionLoading.set(false);
            return;
        }
        if (from > to) {
            this.collectionError.set('O mês inicial não pode ser depois do final.');
            this.collection.set(null);
            this.collectionLoading.set(false);
            return;
        }
        this.collectionLoading.set(true);
        this.collectionError.set(null);
        this.api.collection(from, to).subscribe({
            next: (report) => {
                this.collection.set(report);
                this.collectionLoading.set(false);
            },
            error: (error: unknown) => {
                this.collectionError.set(problemMessage(error, 'Não foi possível carregar a arrecadação.'));
                this.collectionLoading.set(false);
            },
        });
    }
}
