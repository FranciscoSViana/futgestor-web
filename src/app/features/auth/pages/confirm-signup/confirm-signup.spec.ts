import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router, RouterModule } from '@angular/router';
import { ConfirmSignup } from './confirm-signup';

describe('ConfirmSignup', () => {
  function configure(token: string | null) {
    TestBed.configureTestingModule({
      imports: [RouterModule.forRoot([])],
      declarations: [ConfirmSignup],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(token ? { token } : {}) } },
        },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  it('confirma ao abrir, limpa o token da barra de endereço e mostra o grupo criado', async () => {
    configure('abc');
    const fixture = TestBed.createComponent(ConfirmSignup);
    fixture.detectChanges();
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/public/signups/confirm');
    expect(req.request.body).toEqual({ token: 'abc' });
    expect(TestBed.inject(Router).navigate).toHaveBeenCalled();
    req.flush({ groupSlug: 'racha', groupName: 'Racha do Bairro' });
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Tudo certo!');
    expect(text).toContain('Racha do Bairro');
  });

  it('explica quando o link é inválido ou expirou', async () => {
    configure('velho');
    const fixture = TestBed.createComponent(ConfirmSignup);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/public/signups/confirm')
      .flush(
        { status: 422, title: 'Regra de negócio', detail: 'Link inválido, expirado ou já utilizado. Faça o cadastro novamente.', code: 'SIGNUP_LINK_INVALID' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Não foi possível confirmar');
    expect(text).toContain('Link inválido, expirado ou já utilizado');
  });

  it('não chama a API quando o link veio sem token', () => {
    configure(null);
    const fixture = TestBed.createComponent(ConfirmSignup);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/public/signups/confirm');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('link está incompleto');
  });
});
