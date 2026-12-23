import { DOCUMENT } from '@angular/common';
import { inject, Service, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';

const KEY = 'fg-theme';
const MODES: readonly ThemeMode[] = ['system', 'light', 'dark'];

/**
 * Tema da interface: "system" segue o aparelho; "light" e "dark" são escolha da pessoa.
 * A escolha fica só neste navegador (conveniência). Se o armazenamento falhar, segue o aparelho.
 */
@Service()
export class ThemeService {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly state = signal<ThemeMode>(this.read());

  readonly mode = this.state.asReadonly();

  constructor() {
    this.apply(this.state());
  }

  set(mode: ThemeMode): void {
    this.state.set(mode);
    this.apply(mode);
    try {
      if (mode === 'system') {
        localStorage.removeItem(KEY);
      } else {
        localStorage.setItem(KEY, mode);
      }
    } catch {
      // Sem armazenamento (modo privativo): a escolha vale só até recarregar.
    }
  }

  private read(): ThemeMode {
    try {
      const saved = localStorage.getItem(KEY) as ThemeMode | null;
      return saved !== null && MODES.includes(saved) ? saved : 'system';
    } catch {
      return 'system';
    }
  }

  private apply(mode: ThemeMode): void {
    if (mode === 'system') {
      this.root.removeAttribute('data-theme');
    } else {
      this.root.setAttribute('data-theme', mode);
    }
  }
}
