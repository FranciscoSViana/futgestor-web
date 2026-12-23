import { Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { problemMessage } from '../../../../core/http/problem-message';
import { PasswordResetService } from '../../services/password-reset.service';

const passwordsMatch = (group: AbstractControl): ValidationErrors | null =>
    group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };

/**
 * Aberta pelo link de redefinição (/redefinir-senha?token=...). O token sai da barra de endereço assim que a página
 * abre e fica só na memória; a regra de senha é a do back (a mensagem dele é mostrada).
 */
@Component({
    selector: 'app-reset-password',
    standalone: false,
    styleUrl: './reset-password.scss',
    templateUrl: './reset-password.html',
})
export class ResetPassword {
    private readonly formBuilder = inject(NonNullableFormBuilder);
    private readonly service = inject(PasswordResetService);
    private readonly router = inject(Router);

    private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';

    protected readonly hasToken = this.token.length > 0;
    protected readonly submitting = signal(false);
    protected readonly done = signal(false);
    protected readonly errorMessage = signal<string | null>(null);

    protected readonly form = this.formBuilder.group(
        {
            password: ['', [Validators.required]],
            confirm: ['', [Validators.required]],
        },
        { validators: passwordsMatch },
    );

    constructor() {
        if (this.hasToken) {
            void this.router.navigate([], { queryParams: {}, replaceUrl: true });
        }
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
        this.service.confirm(this.token, this.form.controls.password.value).subscribe({
            next: () => {
                this.done.set(true);
                this.submitting.set(false);
            },
            error: (error: unknown) => {
                this.errorMessage.set(
                    problemMessage(error, 'Não foi possível trocar a senha. Peça um novo link e tente de novo.'),
                );
                this.submitting.set(false);
            },
        });
    }
}
