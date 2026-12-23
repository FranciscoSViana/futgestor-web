import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.removeItem('fg-theme');
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    localStorage.removeItem('fg-theme');
    document.documentElement.removeAttribute('data-theme');
  });

  it('começa seguindo o aparelho, sem atributo no <html>', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.mode()).toBe('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('guarda e aplica a escolha da pessoa', () => {
    TestBed.inject(ThemeService).set('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('fg-theme')).toBe('dark');
  });

  it('voltar para "system" limpa a escolha', () => {
    const service = TestBed.inject(ThemeService);
    service.set('light');
    service.set('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(localStorage.getItem('fg-theme')).toBeNull();
  });

  it('lê a escolha salva ao iniciar e ignora valor inválido', () => {
    localStorage.setItem('fg-theme', 'light');
    expect(TestBed.inject(ThemeService).mode()).toBe('light');
    TestBed.resetTestingModule();
    localStorage.setItem('fg-theme', 'roxo');
    expect(TestBed.inject(ThemeService).mode()).toBe('system');
  });
});
