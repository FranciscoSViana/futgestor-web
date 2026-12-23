import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { CurrentUser } from '../../../../core/models/current-user';
import { Icon } from '../../../../shared/icon/icon';
import { ChooseGroup } from './choose-group';

describe('ChooseGroup', () => {
  const logout = vi.fn(() => of(undefined));

  function setup(user: CurrentUser | null) {
    TestBed.configureTestingModule({
      imports: [Icon, RouterModule.forRoot([])],
      declarations: [ChooseGroup],
      providers: [{ provide: AuthService, useValue: { user: signal(user), logout } }],
    });
    const fixture = TestBed.createComponent(ChooseGroup);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  const USER: CurrentUser = {
    userId: 'u1', email: 'a@b.com', fullName: 'Ana Souza',
    memberships: [
      { groupId: 'g2', groupSlug: 'veteranos', groupName: 'Veteranos', role: 'MEMBER' },
      { groupId: 'g1', groupSlug: 'tqfc', groupName: 'TQFC', role: 'MANAGER' },
    ],
  };

  it('lista os grupos em ordem alfabética, com o papel e o link de cada um', () => {
    const { el } = setup(USER);
    const cards = Array.from(el.querySelectorAll<HTMLAnchorElement>('.group-card'));
    expect(cards.map((card) => card.getAttribute('href'))).toEqual(['/g/tqfc', '/g/veteranos']);
    expect(cards[0].textContent).toContain('TQFC');
    expect(cards[0].textContent).toContain('Gestor');
    expect(cards[1].textContent).toContain('Membro');
    expect(el.textContent).toContain('Olá, Ana');
  });

  it('ignora vínculos sem slug (back antigo) e orienta quem não tem grupo', () => {
    const { el } = setup({ ...USER, memberships: [{ groupId: 'g1', role: 'MANAGER' }] });
    expect(el.querySelector('.group-card')).toBeNull();
    expect(el.querySelector('[role="alert"]')!.textContent).toContain('não participa de nenhum grupo');
  });

  it('sair volta ao login', () => {
    const { el } = setup(USER);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
