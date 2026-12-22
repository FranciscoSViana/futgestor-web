import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { GroupSession } from '../models/group-session';
import { GroupSessionService } from '../services/group-session.service';
import { managerGuard } from './manager-guard';

describe('managerGuard', () => {
  function run(role: GroupSession['role']) {
    const current = signal<GroupSession>({ groupId: 'g1', groupSlug: 'tqfc', fullName: 'Ana', role });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: GroupSessionService, useValue: { current, isManager: () => role === 'MANAGER' } },
      ],
    });
    return TestBed.runInInjectionContext(() =>
      managerGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
  }

  it('libera o gestor', () => {
    expect(run('MANAGER')).toBe(true);
  });

  it('manda o membro comum de volta para a lista', () => {
    const result = run('MEMBER') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/g/tqfc/members');
  });
});
