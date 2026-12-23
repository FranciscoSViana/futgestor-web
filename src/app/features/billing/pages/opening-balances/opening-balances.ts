import { Component, computed, inject, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { ImportOpeningBalancesResult } from '../../../../core/models/billing';
import { saveBlob } from '../../../../core/util/download';
import { isIsoDate } from '../../../../core/util/dates';
import { formatMoney } from '../../../../core/util/money';
import { BillingApiService } from '../../services/billing-api.service';

/** Importação do saldo inicial por CSV: baixar o modelo, validar, conferir o resumo e só então gravar. */
@Component({
    selector: 'app-opening-balances',
    standalone: false,
    styleUrl: './opening-balances.scss',
    templateUrl: './opening-balances.html',
})
export class OpeningBalancesPage {
    private readonly api = inject(BillingApiService);

    protected readonly money = formatMoney;

    protected readonly cutoff = signal('');
    protected readonly file = signal<File | null>(null);
    protected readonly working = signal(false);
    protected readonly error = signal<string | null>(null);
    protected readonly result = signal<ImportOpeningBalancesResult | null>(null);

    protected readonly cutoffValid = computed(() => isIsoDate(this.cutoff()) && this.cutoff().endsWith('-01'));
    protected readonly canValidate = computed(() => this.file() !== null && this.cutoffValid() && !this.working());
    /** Pronto para gravar: o arquivo foi validado e ainda não foi confirmado. */
    protected readonly canConfirm = computed(() => {
        const current = this.result();
        return current !== null && current.valid && !current.confirmed && !this.working();
    });

    protected setCutoff(event: Event): void {
        this.cutoff.set((event.target as HTMLInputElement).value);
        this.reset();
    }

    protected setFile(event: Event): void {
        this.file.set((event.target as HTMLInputElement).files?.item(0) ?? null);
        this.reset();
    }

    protected downloadTemplate(): void {
        if (this.working()) {
            return;
        }
        this.working.set(true);
        this.error.set(null);
        this.api.openingBalanceTemplate().subscribe({
            next: (downloaded) => {
                saveBlob(downloaded.blob, downloaded.fileName);
                this.working.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível baixar o modelo.'));
                this.working.set(false);
            },
        });
    }

    protected validate(): void {
        this.send(false, null);
    }

    protected confirm(): void {
        const current = this.result();
        if (current?.valid) {
            this.send(true, current.fileSha256);
        }
    }

    private send(confirm: boolean, sha256: string | null): void {
        const file = this.file();
        if (!file || !this.cutoffValid() || this.working()) {
            return;
        }
        this.working.set(true);
        this.error.set(null);
        this.api.importOpeningBalances(file, this.cutoff(), confirm, sha256).subscribe({
            next: (result) => {
                this.result.set(result);
                this.working.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível processar o arquivo.'));
                this.working.set(false);
            },
        });
    }

    private reset(): void {
        this.result.set(null);
        this.error.set(null);
    }
}
