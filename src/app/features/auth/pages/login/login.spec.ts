import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [Login],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  function setup() {
    const fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const type = (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = () => el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    return { fixture, el, type, submit };
  }

  it('não chama a API com o formulário vazio', async () => {
    const { fixture, el, submit } = setup();
    submit();
    await fixture.whenStable();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/auth/login');
    expect(el.textContent).toContain('Informe um e-mail válido.');
  });

  it('mostra mensagem clara quando as credenciais são inválidas', async () => {
    const { fixture, el, type, submit } = setup();
    type('#email', 'gestor@exemplo.com');
    type('#senha', 'errada');
    submit();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/login')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('E-mail ou senha inválidos.');
  });

  it('entra e vai para a página inicial quando as credenciais estão certas', async () => {
    const { type, submit } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    type('#email', 'gestor@exemplo.com');
    type('#senha', 'segredo');
    submit();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/auth/login')
      .flush({ userId: 'u1', email: 'gestor@exemplo.com', fullName: 'Gestor', memberships: [] });
    expect(navigate).toHaveBeenCalledWith('/');
  });
});
