import { Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ValidationErrors, Validators } from '@angular/forms';
import { problemMessage } from '../../../../core/http/problem-message';
import { SignupService } from '../../services/signup.service';

const passwordsMatch = (group: AbstractControl): ValidationErrors | null =>
  group.get('password')?.value === group.get('confirm')?.value ? null : { mismatch: true };

/**
 * Cadastro de gestor. Nada é criado aqui: o back guarda o pedido e manda um e-mail; só o clique no link cria o
 * grupo. A resposta é sempre a mesma, tenha o e-mail conta ou não.
 */
@Component({
  selector: 'app-signup',
  standalone: false,
  styleUrl: './signup.scss',
  templateUrl: './signup.html',
})
export class Signup {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly service = inject(SignupService);

  protected readonly submitting = signal(false);
  protected readonly sentTo = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.formBuilder.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(72)]],
      confirm: ['', [Validators.required]],
      groupName: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
      acceptedTerms: [false, [Validators.requiredTrue]],
    },
    { validators: passwordsMatch },
  );

  protected submit(): void {
    if (this.submitting()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.service
      .request({
        fullName: value.fullName.trim(),
        email: value.email.trim(),
        password: value.password,
        groupName: value.groupName.trim(),
        acceptedTerms: value.acceptedTerms,
      })
      .subscribe({
        next: () => {
          this.sentTo.set(value.email.trim());
          this.submitting.set(false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(problemMessage(error, 'Não foi possível enviar o cadastro. Tente novamente.'));
          this.submitting.set(false);
        },
      });
  }
}
