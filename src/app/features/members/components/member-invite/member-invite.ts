import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { InvitationIssued } from '../../../../core/models/invitation';
import { Member } from '../../../../core/models/member';
import { InvitationApiService } from '../../services/invitation-api.service';

/**
 * "Convidar para o app": o gestor informa o e-mail da pessoa, o back gera um convite de uso único
 * ligado a este cadastro e o gestor envia o link (WhatsApp ou cópia). O token existe só aqui, na
 * memória da tela: não é guardado em lugar nenhum.
 */
@Component({
    selector: 'app-member-invite',
    standalone: false,
    styleUrl: './member-invite.scss',
    templateUrl: './member-invite.html',
})
export class MemberInvite {
    private readonly api = inject(InvitationApiService);
    private readonly formBuilder = inject(NonNullableFormBuilder);
    private readonly document = inject(DOCUMENT);

    readonly member = input.required<Member>();

    protected readonly open = signal(false);
    protected readonly submitting = signal(false);
    protected readonly errorMessage = signal<string | null>(null);
    protected readonly issued = signal<InvitationIssued | null>(null);
    protected readonly copied = signal<'yes' | 'no' | null>(null);

    protected readonly form = this.formBuilder.group({
        email: ['', [Validators.required, Validators.email]],
    });

    protected readonly link = computed(() => {
        const issued = this.issued();
        return issued
            ? `${this.document.location.origin}/convite?token=${encodeURIComponent(issued.token)}`
            : '';
    });

    protected readonly whatsappUrl = computed(() => {
        const link = this.link();
        if (!link) {
            return '';
        }
        const firstName = this.member().fullName.split(' ')[0];
        const text = `Oi, ${firstName}! Você foi convidado para o FutGestor. Crie sua senha por este link: ${link}`;
        const phone = this.member().phone?.replace(/\D/g, '');
        const target = phone ? `55${phone}` : '';
        return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
    });

    protected toggle(): void {
        this.open.update((value) => !value);
        this.errorMessage.set(null);
    }

    protected submit(): void {
        if (this.submitting()) {
            return;
        }
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }
        this.submitting.set(true);
        this.errorMessage.set(null);
        this.api
            .invite({
                email: this.form.controls.email.value.trim(),
                fullName: this.member().fullName,
                role: 'MEMBER',
                memberId: this.member().id,
            })
            .subscribe({
                next: (issued) => {
                    this.issued.set(issued);
                    this.submitting.set(false);
                },
                error: (error: unknown) => {
                    this.errorMessage.set(problemMessage(error, 'Não foi possível gerar o convite.'));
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
        this.form.reset();
    }
}
