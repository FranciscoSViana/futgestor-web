import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { landingGuard } from './landing-guard';

describe('landingGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function run(): Observable<boolean | UrlTree> {
    return TestBed.runInInjectionContext(() =>
      landingGuard({} as ActivatedRouteSnapshot, { url: '/' } as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;
  }

  it('mostra a landing para quem não tem sessão', () => {
    let result: boolean | UrlTree | undefined;
    run().subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(result).toBe(true);
  });

  it('manda quem já entrou direto para o grupo', () => {
    let result: boolean | UrlTree | undefined;
    run().subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush({
        userId: 'u1',
        email: 'a@b.com',
        fullName: 'Ana',
        memberships: [{ groupId: 'g1', groupSlug: 'tqfc', groupName: 'TQFC', role: 'MANAGER' }],
      });
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/g/tqfc');
  });
});
