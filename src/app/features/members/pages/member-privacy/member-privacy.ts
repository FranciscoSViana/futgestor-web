import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { problemMessage } from '../../../../core/http/problem-message';
import { Member } from '../../../../core/models/member';
import { ANONYMIZED_NAME, PrivacyAction, PrivacyAuditEntry } from '../../../../core/models/member-privacy';
import { saveBlob } from '../../../../core/util/download';
import { formatMoney } from '../../../../core/util/money';
import { BillingApiService } from '../../../billing/services/billing-api.service';
import { MemberApiService } from '../../services/member-api.service';
import { MemberPrivacyApiService } from '../../services/member-privacy-api.service';

/** Texto digitado vs nome do membro: ignora maiúsculas e espaços repetidos, como o back. */
export function sameName(a: string, b: string): boolean {
    const clean = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();
    return clean(a) !== '' && clean(a) === clean(b);
}

/** Privacidade e LGPD: exportar os dados de um membro, anonimizá-lo e ver o histórico. Só gestor. */
@Component({
    selector: 'app-member-privacy',
    standalone: false,
    styleUrl: './member-privacy.scss',
    templateUrl: './member-privacy.html',
})
export class MemberPrivacyPage {
    private readonly members = inject(MemberApiService);
    private readonly privacy = inject(MemberPrivacyApiService);
    private readonly billing = inject(BillingApiService);

    protected readonly actionLabel: Record<PrivacyAction, string> = {
        EXPORT: 'Exportação de dados',
        ANONYMIZE: 'Anonimização',
    };

    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly notice = signal<string | null>(null);
    protected readonly list = signal<Member[]>([]);
    protected readonly history = signal<PrivacyAuditEntry[]>([]);
    protected readonly search = signal('');
    protected readonly busyId = signal<string | null>(null);

    protected readonly target = signal<Member | null>(null);
    protected readonly typedName = signal('');
    protected readonly outstanding = signal<number | null>(null);

    protected readonly visible = computed(() => {
        const term = this.search().trim().toLowerCase();
        return this.list().filter((member) => term === '' || member.fullName.toLowerCase().includes(term));
    });
    protected readonly canConfirm = computed(() => {
        const member = this.target();
        return member !== null && this.busyId() === null && sameName(this.typedName(), member.fullName);
    });

    constructor() {
        this.load();
    }

    protected isAnonymized(member: Member): boolean {
        return member.fullName === ANONYMIZED_NAME;
    }

    protected money(value: number): string {
        return formatMoney(value);
    }

    protected load(): void {
        this.loading.set(true);
        this.error.set(null);
        forkJoin({ members: this.members.list(), history: this.privacy.audit() }).subscribe({
            next: ({ members, history }) => {
                this.list.set(members);
                this.history.set(history);
                this.loading.set(false);
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível carregar.'));
                this.loading.set(false);
            },
        });
    }

    private refreshHistory(): void {
        this.privacy.audit().subscribe({ next: (history) => this.history.set(history) });
    }

    protected onSearch(event: Event): void {
        this.search.set((event.target as HTMLInputElement).value);
    }

    protected onTyped(event: Event): void {
        this.typedName.set((event.target as HTMLInputElement).value);
    }

    protected exportData(member: Member): void {
        this.error.set(null);
        this.notice.set(null);
        this.busyId.set(member.id);
        this.privacy.personalData(member.id).subscribe({
            next: (data) => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                saveBlob(blob, `dados-membro-${member.id.slice(0, 8)}.json`);
                this.notice.set('Arquivo gerado. A exportação ficou registrada no histórico.');
                this.busyId.set(null);
                this.refreshHistory();
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível exportar os dados.'));
                this.busyId.set(null);
            },
        });
    }

    protected startAnonymize(member: Member): void {
        this.error.set(null);
        this.notice.set(null);
        this.target.set(member);
        this.typedName.set('');
        this.outstanding.set(null);
        // Só um aviso: se o extrato não carregar, a anonimização continua possível.
        this.billing.statement(member.id).subscribe({
            next: (statement) => {
                if (this.target()?.id === member.id) {
                    this.outstanding.set(statement.totalOutstanding);
                }
            },
            error: () => undefined,
        });
    }

    protected cancelAnonymize(): void {
        this.target.set(null);
        this.typedName.set('');
        this.outstanding.set(null);
    }

    protected confirmAnonymize(): void {
        const member = this.target();
        if (member === null || !this.canConfirm()) {
            return;
        }
        this.error.set(null);
        this.busyId.set(member.id);
        this.privacy.anonymize(member.id, this.typedName()).subscribe({
            next: () => {
                this.notice.set('Membro anonimizado. Essa ação não pode ser desfeita.');
                this.busyId.set(null);
                this.cancelAnonymize();
                this.load();
            },
            error: (error: unknown) => {
                this.error.set(problemMessage(error, 'Não foi possível anonimizar.'));
                this.busyId.set(null);
            },
        });
    }
}
