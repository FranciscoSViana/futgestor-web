import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop'; // NOVO
import { NavigationEnd, Router } from '@angular/router'; // ALTERADO
import { filter, map } from 'rxjs'; // NOVO
import { AuthService } from '../../core/services/auth.service';
import { GroupSessionService } from '../../core/services/group-session.service';
import { ThemeMode, ThemeService } from '../../core/services/theme.service';

interface NavItem {
  label: string;
  icon: string;
  path: string | null; // null = ainda não disponível
  managerOnly?: boolean;
  memberOnly?: boolean; // NOVO: o gestor já tem "Eventos"
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Início', icon: 'home', path: 'dashboard' },
  { label: 'Membros', icon: 'users', path: 'members' },
  { label: 'Plano', icon: 'plan', path: 'plan' },
  { label: 'Cobranças', icon: 'wallet', path: 'billing' },
  { label: 'Eventos', icon: 'calendar', path: 'events', managerOnly: true },
  { label: 'Agenda', icon: 'calendar', path: 'events/agenda', memberOnly: true }, // NOVO
  { label: 'Relatórios', icon: 'chart', path: 'billing/reports', managerOnly: true }, // NOVO
];

const THEMES: { mode: ThemeMode; icon: string; label: string }[] = [
  { mode: 'system', icon: 'monitor', label: 'Automático' },
  { mode: 'light', icon: 'sun', label: 'Claro' },
  { mode: 'dark', icon: 'moon', label: 'Escuro' },
];

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  standalone: false,
})
export class MainLayout {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);

  protected readonly session = inject(GroupSessionService).current;
  protected readonly themes = THEMES;
  protected readonly themeMode = this.theme.mode;

  protected readonly slug = computed(() => this.session()?.groupSlug ?? '');
  protected readonly roleLabel = computed(() => (this.session()?.role === 'MANAGER' ? 'Gestor' : 'Membro'));

  /** Nome do grupo (vem do back 9.4); enquanto não vem, mostra o slug em maiúsculas. */
  protected readonly groupName = computed(() => {
    const slug = this.slug();
    const found = this.auth.user()?.memberships.find((membership) => membership.groupSlug === slug);
    return found?.groupName ?? slug.toUpperCase();
  });

  protected readonly groupInitial = computed(() => this.groupName().charAt(0).toUpperCase() || 'F');

  /** Só oferece "trocar de grupo" a quem participa de mais de um. */
  protected readonly canSwitchGroup = computed(
    () => (this.auth.user()?.memberships.filter((membership) => !!membership.groupSlug).length ?? 0) > 1,
  );

  protected readonly initials = computed(() => {
    const parts = (this.session()?.fullName ?? '').trim().split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? '?').slice(0, 2);
    return letters.toUpperCase();
  });

  /** Itens que a pessoa pode usar; os de gestor somem para o membro comum. */
  protected readonly visibleItems = computed(() =>
    NAV_ITEMS.filter((item) => {
      const manager = this.session()?.role === 'MANAGER'; // NOVO
      return (!item.managerOnly || manager) && (!item.memberOnly || !manager); // NOVO
    }),
  );

  private readonly currentUrl = toSignal( // NOVO
    this.router.events.pipe( // NOVO
      filter((event) => event instanceof NavigationEnd), // NOVO
      map(() => this.router.url), // NOVO
    ), // NOVO
    { initialValue: this.router.url }, // NOVO
  ); // NOVO

  /** Só um item fica ativo: o de caminho mais longo que casa (Relatórios vence Cobranças). */ // NOVO
  protected readonly activePath = computed(() => { // NOVO
    const url = this.currentUrl().split(/[?#]/)[0]; // NOVO
    const base = `/g/${this.slug()}/`; // NOVO
    let best: string | null = null; // NOVO
    for (const item of this.visibleItems()) { // NOVO
      if (!item.path) continue; // NOVO
      const full = base + item.path; // NOVO
      const matches = url === full || url.startsWith(full + '/'); // NOVO
      if (matches && (best === null || item.path.length > best.length)) best = item.path; // NOVO
    } // NOVO
    return best; // NOVO
  }); // NOVO

  protected setTheme(mode: ThemeMode): void {
    this.theme.set(mode);
  }

  /** No celular o seletor completo não cabe: um botão alterna entre os três modos. */
  protected cycleTheme(): void {
    const index = THEMES.findIndex((item) => item.mode === this.themeMode());
    this.theme.set(THEMES[(index + 1) % THEMES.length].mode);
  }

  protected themeIcon(): string {
    return THEMES.find((item) => item.mode === this.themeMode())?.icon ?? 'monitor';
  }

  protected themeLabel(): string {
    return THEMES.find((item) => item.mode === this.themeMode())?.label ?? 'Automático';
  }

  protected skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('conteudo')?.focus();
  }

  protected logout(): void {
    const goToLogin = () => void this.router.navigate(['/login']);
    this.auth.logout().subscribe({ next: goToLogin, error: goToLogin });
  }
}
