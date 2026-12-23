import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { Member } from '../../../../core/models/member';
import { FeeExemption } from '../../../../core/models/plan';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { formatMonth } from '../../../../core/util/money';
import { currentMonth, isMonth, monthValidator } from '../../../../core/util/validators';
import { MemberApiService } from '../../../members/services/member-api.service';
import { ExemptionApiService } from '../../services/exemption-api.service';

/** Isenções da mensalidade por membro (ex.: desempregado, lesão longa). Todos leem; só o gestor altera. */
@Component({
    selector: 'app-exemptions',
    standalone: false,
    styleUrl: './exemptions.scss',
    templateUrl: './exemptions.html',
})
export class Exemptions {
    private readonly api = inject(ExemptionApiService);
    private readonly memberApi = inject(MemberApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);

    protected readonly isManager = inject(GroupSessionService).isManager;
    protected readonly month = formatMonth;

    protected readonly items = signal<FeeExemption[]>([]);
    protected readonly members = signal<Member[]>([]);
    protected readonly loading = signal(true);
    protected readonly error = signal<string | null>(null);
    protected readonly saving = signal(false);
    protected readonly ending = signal<string | null>(null);
    protected readonly endError = signal<string | null>(null);

    private readonly names = computed(() => new Map(this.members().map((member) => [member.id, member.fullName])));
    protected readonly selectable = computed(() => this.members().filter((member) => member.status !== 'INACTIVE'));

    protected readonly grantForm = this.formBuilder.group({
        memberId: ['', [Validators.required]],
        from: [currentMonth(), [Validators.required, monthValidator]],
        until: [''],
        reason: ['', [Validators.maxLength(200)]],
    });

    protected readonly endForm = this.formBuilder.group({ until: [''] });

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
                this.error.set(problemMessage(error, 'Não foi possível carregar as isenções.'));
                this.loading.set(false);
            },
        });
    }

    protected nameOf(memberId: string): string {
        return this.names().get(memberId) ?? 'Membro removido';
    }

    protected grant(): void {
        if (this.saving()) {
            return;
        }
        const value = this.grantForm.getRawValue();
        const until = value.until.trim();
        if (this.grantForm.invalid || (until !== '' && !isMonth(until))) {
            this.grantForm.markAllAsTouched();
            return;
        }
        this.saving.set(true);
        this.error.set(null);
        this.api
            .grant({
                memberId: value.memberId,
                from: value.from,
                until: until === '' ? null : until,
                reason: value.reason.trim() === '' ? null : value.reason.trim(),
            })
            .subscribe({
                next: (created) => {
                    this.items.update((list) => [created, ...list]);
                    this.grantForm.reset({ memberId: '', from: currentMonth(), until: '', reason: '' });
                    this.saving.set(false);
                },
                error: (error: unknown) => {
                    this.error.set(problemMessage(error, 'Não foi possível conceder a isenção.'));
                    this.saving.set(false);
                },
            });
    }

    protected openEnd(item: FeeExemption): void {
        this.endError.set(null);
        this.endForm.reset({ until: currentMonth() });
        this.ending.set(item.id);
    }

    protected closeEnd(): void {
        this.ending.set(null);
    }

    protected confirmEnd(item: FeeExemption): void {
        const until = this.endForm.controls.until.value;
        if (!isMonth(until)) {
            this.endError.set('Informe o último mês da isenção.');
            return;
        }
        this.saving.set(true);
        this.endError.set(null);
        this.api.end(item.id, until).subscribe({
            next: (updated) => {
                this.items.update((list) => list.map((current) => (current.id === updated.id ? updated : current)));
                this.ending.set(null);
                this.saving.set(false);
            },
            error: (error: unknown) => {
                this.endError.set(problemMessage(error, 'Não foi possível encerrar a isenção.'));
                this.saving.set(false);
            },
        });
    }
}
