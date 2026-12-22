import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-no-access',
  standalone: false,
  styleUrl: './no-access.scss',
  templateUrl: './no-access.html',
})
export class NoAccess {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly group = inject(ActivatedRoute).snapshot.queryParamMap.get('grupo');

  protected logout(): void {
    const goToLogin = () => void this.router.navigate(['/login']);
    this.auth.logout().subscribe({ next: goToLogin, error: goToLogin });
  }
}
