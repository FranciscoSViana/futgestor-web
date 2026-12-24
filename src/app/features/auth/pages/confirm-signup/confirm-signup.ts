import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { problemMessage } from '../../../../core/http/problem-message';
import { SignupService } from '../../services/signup.service';

/**
 * Aberta pelo link do e-mail (/cadastro/confirmar?token=...). Confirma sozinha ao abrir: o token sai da barra de
 * endereço e fica só na memória. A confirmação é um POST (não um GET), então leitores de link de e-mail não a consomem.
 */
@Component({
  selector: 'app-confirm-signup',
  standalone: false,
  styleUrl: './confirm-signup.scss',
  templateUrl: './confirm-signup.html',
})
export class ConfirmSignup {
  private readonly service = inject(SignupService);
  private readonly router = inject(Router);

  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';

  protected readonly status = signal<'loading' | 'done' | 'error'>(this.token ? 'loading' : 'error');
  protected readonly groupName = signal('');
  protected readonly errorMessage = signal<string>(
    'Este link está incompleto. Faça o cadastro novamente para receber outro.',
  );

  constructor() {
    if (!this.token) {
      return;
    }
    void this.router.navigate([], { queryParams: {}, replaceUrl: true });
    this.service.confirm(this.token).subscribe({
      next: (result) => {
        this.groupName.set(result.groupName);
        this.status.set('done');
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          problemMessage(error, 'Não foi possível confirmar o cadastro. Faça o cadastro novamente.'),
        );
        this.status.set('error');
      },
    });
  }
}
