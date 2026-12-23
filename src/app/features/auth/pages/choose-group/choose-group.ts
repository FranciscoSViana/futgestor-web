import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

/** "Em qual grupo você quer entrar?" Aparece para quem participa de mais de um grupo. */
@Component({
  selector: 'app-choose-group',
  standalone: false,
  styleUrl: './choose-group.scss',
  templateUrl: './choose-group.html',
})
export class ChooseGroup {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly firstName = computed(() => (this.auth.user()?.fullName ?? '').trim().split(/\s+/)[0] ?? '');

  protected readonly groups = computed(() =>
    (this.auth.user()?.memberships ?? [])
      .filter((membership) => !!membership.groupSlug)
      .map((membership) => {
        const slug = membership.groupSlug as string;
        const name = membership.groupName ?? slug.toUpperCase();
        return {
          slug,
          name,
          initial: name.charAt(0).toUpperCase(),
          role: membership.role === 'MANAGER' ? 'Gestor' : 'Membro',
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
  );

  protected logout(): void {
    const goToLogin = () => void this.router.navigate(['/login']);
    this.auth.logout().subscribe({ next: goToLogin, error: goToLogin });
  }
}
