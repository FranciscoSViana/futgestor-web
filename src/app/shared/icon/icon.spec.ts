import { TestBed } from '@angular/core/testing';
import { Icon, ICON_NAMES } from './icon';

describe('Icon', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [Icon] }));

  function render(name: string): HTMLElement {
    const fixture = TestBed.createComponent(Icon);
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('desenha o ícone como SVG decorativo', () => {
    const svg = render('home').querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
  });

  it('um nome desconhecido não desenha nada e não quebra', () => {
    expect(render('nao-existe').querySelectorAll('path').length).toBe(0);
  });

  it('todo ícone da lista tem ao menos um traço', () => {
    for (const name of ICON_NAMES) {
      expect(render(name).querySelectorAll('path').length, name).toBeGreaterThan(0);
    }
  });
});
