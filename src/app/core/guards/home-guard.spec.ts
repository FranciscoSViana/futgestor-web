import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { AppConfigService } from '../config/app-config.service';
import { Membership } from '../models/current-user';
import { AuthService } from '../services/auth.service';
import { homeGuard } from './home-guard';

describe('homeGuard', () => {
  function run(authenticated: boolean, memberships: Membership[]): string {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: AppConfigService, useValue: { defaultGroupSlug: 'tqfc' } },
        {
          provide: AuthService,
          useValue: { restore: () => of(authenticated), user: signal({ memberships }) },
        },
      ],
    });
    let tree!: UrlTree;
    (TestBed.runInInjectionContext(() => homeGuard({} as never, {} as never)) as Observable<UrlTree>).subscribe(
      (value) => (tree = value),
    );
    return TestBed.inject(Router).serializeUrl(tree);
  }

  const group = (slug: string): Membership => ({ groupId: slug, groupSlug: slug, groupName: slug, role: 'MEMBER' });

  it('sem sessão, vai para o login', () => {
    expect(run(false, [])).toBe('/login');
  });

  it('com um grupo, entra direto nele', () => {
    expect(run(true, [group('veteranos')])).toBe('/g/veteranos');
  });

  it('com mais de um grupo, abre o seletor', () => {
    expect(run(true, [group('tqfc'), group('veteranos')])).toBe('/grupos');
  });

  it('sem slug nos vínculos (back antigo), usa o grupo padrão', () => {
    expect(run(true, [{ groupId: 'g1', role: 'MANAGER' }])).toBe('/g/tqfc');
  });
});
