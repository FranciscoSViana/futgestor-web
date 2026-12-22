import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Observable } from 'rxjs';
import { groupGuard } from './group-guard';

describe('groupGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  function run(slug: string): Observable<boolean | UrlTree> {
    const route = { paramMap: convertToParamMap({ slug }) } as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() =>
      groupGuard(route, {} as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;
  }

  it('libera quando há vínculo com o grupo', () => {
    let result: boolean | UrlTree | undefined;
    run('tqfc').subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/g/tqfc/me')
      .flush({ groupId: 'g1', groupSlug: 'tqfc', fullName: 'Ana', role: 'MEMBER' });
    expect(result).toBe(true);
  });

  it('manda para "sem acesso" quando não há vínculo', () => {
    let result: boolean | UrlTree | undefined;
    run('outro').subscribe((value) => (result = value));
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/g/outro/me')
      .flush(null, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/sem-acesso?grupo=outro');
  });
});
