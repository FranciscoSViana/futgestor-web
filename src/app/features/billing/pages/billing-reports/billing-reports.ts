import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs'; // NOVO
import { problemMessage } from '../../../../core/http/problem-message';
import { CollectionReport, DelinquencyReport } from '../../../../core/models/billing-report';
import { formatDate, isIsoDate, today } from '../../../../core/util/dates';
import { saveBlob } from '../../../../core/util/download';
import { whatsappUrl } from '../../../../core/util/whatsapp'; // NOVO
import { formatMoney, formatMonth } from '../../../../core/util/money';
import { currentMonth, isMonth } from '../../../../core/util/validators';
import { MemberApiService } from '../../../members/services/member-api.service'; // NOVO
import { BillingReportApiService } from '../../services/billing-report-api.service';

/** "2026-12" menos `back` meses. */
function monthsBefore(month: string, back: number): string {
    const [year, mm] = month.split('-').map(Number);
    const index = year * 12 + (mm - 1) - back;
    return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** O que o gestor pode fazer por quem está em atraso: o texto pronto e, se autorizado, o link do WhatsApp. */ // NOVO
interface CollectRow { // NOVO
    text: string; // NOVO
    whatsappUrl: string | null; // NOVO
    reason: string | null; // NOVO
} // NOVO

/** Relatórios de cobrança: inadimplência em uma data e arrecadação por mês. Só gestor. */
@Component({
    selector: 'app-billing-reports',
    standalone: false,
    styleUrl: './billing-reports.scss',
    templateUrl: './billing-reports.html',
})
export class BillingReportsPage {
    private readonly api = inject(BillingReportApiService);
    private readonly memberApi = inject(MemberApiService); // NOVO

    protected readonly money = formatMoney;
    protected readonly date = formatDate;
    protected readonly monthLabel = formatMonth;

    protected readonly asOf = signal(today());
    protected readonly delinquency = signal<DelinquencyReport | null>(null);
    protected readonly delinquencyLoading = signal(true);
    protected readonly delinquencyError = signal<string | null>(null);
    protected readonly exporting = signal(false);

    /** Preparada sob demanda (botão): só então buscamos mensagens, telefones e autorizações. */ // NOVO
    protected readonly collectPlan = signal<Map<string, CollectRow> | null>(null); // NOVO
    protected readonly collecting = signal(false); // NOVO
    protected readonly collectError = signal<string | null>(null); // NOVO
    protected readonly copiedId = signal<string | null>(null); // NOVO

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
        this.collectPlan.set(null); // NOVO
        this.collectError.set(null); // NOVO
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

    /**
     * Junta o texto de cobrança de cada atrasado com o telefone e a autorização dele. Nada é enviado: o gestor
     * abre a conversa no próprio WhatsApp e aperta enviar. Sem autorização, só a opção de copiar o texto.
     */ // NOVO
    protected prepareCollection(): void { // NOVO
        if (this.collecting() || !isIsoDate(this.asOf())) { // NOVO
            return; // NOVO
        } // NOVO
        this.collecting.set(true); // NOVO
        this.collectError.set(null); // NOVO
        forkJoin({ // NOVO
            messages: this.api.collectionMessages(this.asOf()), // NOVO
            consents: this.memberApi.collectionConsents(), // NOVO
            members: this.memberApi.list(), // NOVO
        }).subscribe({ // NOVO
            next: ({ messages, consents, members }) => { // NOVO
                const authorized = new Set(consents.filter((item) => item.whatsapp).map((item) => item.memberId)); // NOVO
                const phones = new Map(members.map((member) => [member.id, member.phone])); // NOVO
                const plan = new Map<string, CollectRow>(); // NOVO
                for (const message of messages.individualMessages) { // NOVO
                    const allowed = authorized.has(message.memberId); // NOVO
                    const url = allowed ? whatsappUrl(phones.get(message.memberId) ?? null, message.text) : null; // NOVO
                    plan.set(message.memberId, { // NOVO
                        text: message.text, // NOVO
                        whatsappUrl: url, // NOVO
                        reason: !allowed // NOVO
                            ? 'Não autorizou cobrança pelo WhatsApp.' // NOVO
                            : url ? null : 'Sem telefone válido cadastrado.', // NOVO
                    }); // NOVO
                } // NOVO
                this.collectPlan.set(plan); // NOVO
                this.collecting.set(false); // NOVO
            }, // NOVO
            error: (error: unknown) => { // NOVO
                this.collectError.set(problemMessage(error, 'Não foi possível preparar as mensagens.')); // NOVO
                this.collecting.set(false); // NOVO
            }, // NOVO
        }); // NOVO
    } // NOVO

    protected copyMessage(memberId: string, text: string): void { // NOVO
        const clipboard = navigator.clipboard; // NOVO
        if (!clipboard) { // NOVO
            this.collectError.set('Seu navegador não permite copiar daqui. Selecione o texto manualmente.'); // NOVO
            return; // NOVO
        } // NOVO
        clipboard.writeText(text).then( // NOVO
            () => this.copiedId.set(memberId), // NOVO
            () => this.collectError.set('Não foi possível copiar a mensagem.'), // NOVO
        ); // NOVO
    } // NOVO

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
