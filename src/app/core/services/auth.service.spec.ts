import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

const USER = { userId: 'u1', email: 'a@b.com', fullName: 'Ana', memberships: [] };

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('login guarda o usuário em memória', () => {
    auth.login('a@b.com', 'x').subscribe();
    const req = http.expectOne('/api/v1/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'a@b.com', password: 'x' });
    req.flush(USER);
    expect(auth.isAuthenticated()).toBe(true);
    expect(auth.user()?.fullName).toBe('Ana');
  });

  it('restore devolve true e guarda o usuário quando há sessão', () => {
    let result: boolean | undefined;
    auth.restore().subscribe((value) => (result = value));
    http.expectOne('/api/v1/auth/me').flush(USER);
    expect(result).toBe(true);
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('restore devolve false em 401 e não consulta de novo depois de logado', () => {
    let result: boolean | undefined;
    auth.restore().subscribe((value) => (result = value));
    http.expectOne('/api/v1/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(result).toBe(false);

    auth.login('a@b.com', 'x').subscribe();
    http.expectOne('/api/v1/auth/login').flush(USER);
    auth.restore().subscribe();
    http.expectNone('/api/v1/auth/me');
  });

  it('logout limpa o estado mesmo se a chamada falhar', () => {
    auth.login('a@b.com', 'x').subscribe();
    http.expectOne('/api/v1/auth/login').flush(USER);

    auth.logout().subscribe({ error: () => undefined });
    http.expectOne('/api/v1/auth/logout').flush(null, { status: 500, statusText: 'Erro' });
    expect(auth.isAuthenticated()).toBe(false);
  });
});
