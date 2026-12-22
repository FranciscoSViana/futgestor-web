import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function run(url: string): Observable<boolean | UrlTree> {
    return TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;
  }

  it('libera quando existe sessão', () => {
    let result: boolean | UrlTree | undefined;
    run('/g/tqfc/dashboard').subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush({ userId: 'u1', email: 'a@b.com', fullName: 'Ana', memberships: [] });
    expect(result).toBe(true);
  });

  it('manda para o login guardando a página pedida', () => {
    let result: boolean | UrlTree | undefined;
    run('/g/tqfc/dashboard').subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fg%2Ftqfc%2Fdashboard',
    );
  });
});
