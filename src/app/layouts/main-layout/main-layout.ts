import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { GroupSessionService } from '../../core/services/group-session.service';

interface NavItem {
  label: string;
  icon: string;
  path: string | null; // null = ainda não disponível
  managerOnly?: boolean; // NOVO
}

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  standalone: false,
})
export class MainLayout {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly slug$ = this.route.paramMap.pipe(
    map((params) => (params.get('slug') ?? '').toUpperCase()),
  );

  protected readonly session = inject(GroupSessionService).current;
  protected readonly roleLabel = computed(() =>
    this.session()?.role === 'MANAGER' ? 'Gestor' : 'Membro',
  );

  protected readonly navItems: NavItem[] = [
    { label: 'Início', icon: '🏠', path: 'dashboard' },
    { label: 'Membros', icon: '👥', path: 'members' },
    { label: 'Plano', icon: '📋', path: 'plan' },
    { label: 'Cobranças', icon: '💰', path: 'billing' },
    { label: 'Eventos', icon: '⚽', path: 'events', managerOnly: true },
    { label: 'Relatórios', icon: '📊', path: null }, // continua "Em breve"
  ];

  /** Itens que a pessoa pode usar; os de gestor somem para o membro comum. */ // NOVO
  protected readonly visibleItems = computed(() => // NOVO
    this.navItems.filter((item) => !item.managerOnly || this.session()?.role === 'MANAGER'), // NOVO
  ); // NOVO

  protected skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('conteudo')?.focus();
  }

  protected logout(): void {
    const goToLogin = () => void this.router.navigate(['/login']);
    this.auth.logout().subscribe({ next: goToLogin, error: goToLogin });
  }
}
