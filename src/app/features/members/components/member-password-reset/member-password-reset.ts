import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { problemMessage } from '../../../../core/http/problem-message';
import { Member } from '../../../../core/models/member';
import { PasswordResetIssued, RecoveryChannel } from '../../../../core/models/password-reset';
import { MemberPasswordResetApiService } from '../../services/member-password-reset-api.service';

/**
 * "Redefinir senha" de quem já tem acesso. O gestor escolhe: gerar o link para repassar (WhatsApp ou cópia)
 * ou mandar direto para o e-mail da pessoa. No envio direto o gestor nem vê o link. O token existe só aqui,
 * na memória da tela.
 */
@Component({
    selector: 'app-member-password-reset',
    standalone: false,
    styleUrl: './member-password-reset.scss',
    templateUrl: './member-password-reset.html',
})
export class MemberPasswordReset {
    private readonly api = inject(MemberPasswordResetApiService);
    private readonly document = inject(DOCUMENT);

    readonly member = input.required<Member>();

    protected readonly open = signal(false);
    protected readonly submitting = signal(false);
    protected readonly errorMessage = signal<string | null>(null);
    protected readonly issued = signal<PasswordResetIssued | null>(null);
    protected readonly copied = signal<'yes' | 'no' | null>(null);

    protected readonly link = computed(() => {
        const token = this.issued()?.token;
        return token ? `${this.document.location.origin}/redefinir-senha?token=${encodeURIComponent(token)}` : '';
    });

    protected readonly whatsappUrl = computed(() => {
        const link = this.link();
        if (!link) {
            return '';
        }
        const firstName = this.member().fullName.split(' ')[0];
        const text = `Oi, ${firstName}! Para criar uma nova senha no FutGestor, use este link (vale por 30 minutos): ${link}`;
        const phone = this.member().phone?.replace(/\D/g, '');
        return `https://wa.me/${phone ? `55${phone}` : ''}?text=${encodeURIComponent(text)}`;
    });

    protected toggle(): void {
        this.open.update((value) => !value);
        this.errorMessage.set(null);
    }

    protected generate(channel: RecoveryChannel): void {
        if (this.submitting()) {
            return;
        }
        this.submitting.set(true);
        this.errorMessage.set(null);
        this.api.issue(this.member().id, channel).subscribe({
            next: (issued) => {
                this.issued.set(issued);
                this.submitting.set(false);
            },
            error: (error: unknown) => {
                this.errorMessage.set(problemMessage(error, 'Não foi possível gerar o link.'));
                this.submitting.set(false);
            },
        });
    }

    protected async copy(): Promise<void> {
        try {
            await navigator.clipboard.writeText(this.link());
            this.copied.set('yes');
        } catch {
            this.copied.set('no');
        }
    }

    protected close(): void {
        this.open.set(false);
        this.issued.set(null);
        this.copied.set(null);
        this.errorMessage.set(null);
    }
}
