import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable } from 'rxjs';
import { guestGuard } from './guest-guard';

describe('guestGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function run(): Observable<boolean | UrlTree> {
    return TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;
  }

  it('libera o login para quem não está logado', () => {
    let result: boolean | UrlTree | undefined;
    run().subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(result).toBe(true);
  });

  it('manda quem já está logado para o início', () => {
    let result: boolean | UrlTree | undefined;
    run().subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/me')
      .flush({ userId: 'u1', email: 'a@b.com', fullName: 'Ana', memberships: [] });
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });
});
