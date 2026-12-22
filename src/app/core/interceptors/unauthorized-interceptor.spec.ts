import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { unauthorizedInterceptor } from './unauthorized-interceptor';

describe('unauthorizedInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([unauthorizedInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  it('volta para o login quando a sessão expira numa chamada da API', () => {
    http.get('/api/v1/g/tqfc/members').subscribe({ error: () => undefined });
    controller
      .expectOne('/api/v1/g/tqfc/members')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });

  it('não redireciona em erro das próprias chamadas de /auth/', () => {
    http.post('/api/v1/auth/login', {}).subscribe({ error: () => undefined });
    controller
      .expectOne('/api/v1/auth/login')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('não mexe em outros erros', () => {
    const clear = vi.spyOn(TestBed.inject(AuthService), 'clear');
    http.get('/api/v1/g/tqfc/members').subscribe({ error: () => undefined });
    controller.expectOne('/api/v1/g/tqfc/members').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(clear).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});
