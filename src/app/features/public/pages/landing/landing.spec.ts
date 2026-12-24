import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { Icon } from '../../../../shared/icon/icon'; // NOVO
import { SharedModule } from '../../../../shared/shared-module';
import { Landing } from './landing';

describe('Landing', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Icon, SharedModule, RouterModule.forRoot([])], // NOVO: Icon importado direto
      declarations: [Landing],
    }).compileComponents();
  });

  it('apresenta o produto e leva para o cadastro e para o login', async () => {
    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('O grupo organizado, sem planilha.');
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(links).toContain('/cadastro');
    expect(links).toContain('/login');
    expect(links).toContain('/termos');
    expect(links).toContain('/privacidade');
  });

  it('mostra os passos e os recursos', async () => {
    const fixture = TestBed.createComponent(Landing);
    fixture.detectChanges();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelectorAll('.steps li').length).toBe(3);
    expect(el.querySelectorAll('.features li').length).toBe(6);
  });
});
