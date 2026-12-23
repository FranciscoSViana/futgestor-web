import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { PasswordResetService } from '../../services/password-reset.service';

/**
 * "Esqueci minha senha". A resposta é sempre a mesma, exista a conta ou não: a tela não diz se o e-mail
 * está cadastrado.
 */
@Component({
    selector: 'app-forgot-password',
    standalone: false,
    styleUrl: './forgot-password.scss',
    templateUrl: './forgot-password.html',
})
export class ForgotPassword {
    private readonly formBuilder = inject(NonNullableFormBuilder);
    private readonly service = inject(PasswordResetService);

    protected readonly submitting = signal(false);
    protected readonly sent = signal(false);
    protected readonly errorMessage = signal<string | null>(null);

    protected readonly form = this.formBuilder.group({
        email: ['', [Validators.required, Validators.email]],
    });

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
        this.service.request(this.form.controls.email.value.trim()).subscribe({
            next: () => {
                this.sent.set(true);
                this.submitting.set(false);
            },
            error: (error: unknown) => {
                this.errorMessage.set(problemMessage(error, 'Não foi possível enviar o pedido. Tente novamente.'));
                this.submitting.set(false);
            },
        });
    }
}
