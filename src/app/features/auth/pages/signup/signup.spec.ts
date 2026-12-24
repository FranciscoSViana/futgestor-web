import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Signup } from './signup';

describe('Signup', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [Signup],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  function setup() {
    const fixture = TestBed.createComponent(Signup);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const type = (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const accept = () => {
      const box = el.querySelector<HTMLInputElement>('#termos')!;
      box.checked = true;
      box.dispatchEvent(new Event('change'));
    };
    const submit = () => el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    const fill = () => {
      type('#nome', 'Ana Souza');
      type('#grupo', 'Racha do Bairro');
      type('#email-cadastro', 'ana@exemplo.com');
      type('#senha-cadastro', 'senha-segura-123');
      type('#confirmar-cadastro', 'senha-segura-123');
    };
    return { fixture, el, type, accept, submit, fill };
  }

  it('não chama a API com o formulário vazio', async () => {
    const { fixture, el, submit } = setup();
    submit();
    await fixture.whenStable();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/public/signups');
    expect(el.textContent).toContain('Informe seu nome');
  });

  it('exige o aceite dos termos', async () => {
    const { fixture, el, fill, submit } = setup();
    fill();
    submit();
    await fixture.whenStable();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/public/signups');
    expect(el.textContent).toContain('aceite os termos');
  });

  it('exige senhas iguais', async () => {
    const { fixture, el, fill, type, accept, submit } = setup();
    fill();
    type('#confirmar-cadastro', 'outra-senha-123');
    accept();
    submit();
    await fixture.whenStable();
    TestBed.inject(HttpTestingController).expectNone('/api/v1/public/signups');
    expect(el.textContent).toContain('As senhas precisam ser iguais.');
  });

  it('envia o cadastro e avisa para conferir o e-mail', async () => {
    const { fixture, el, fill, accept, submit } = setup();
    fill();
    accept();
    submit();
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/public/signups');
    expect(req.request.body).toEqual({
      fullName: 'Ana Souza',
      email: 'ana@exemplo.com',
      password: 'senha-segura-123',
      groupName: 'Racha do Bairro',
      acceptedTerms: true,
    });
    req.flush(null, { status: 202, statusText: 'Accepted' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Confira seu e-mail');
    expect(el.textContent).toContain('ana@exemplo.com');
  });

  it('mostra a mensagem do servidor quando o pedido é recusado', async () => {
    const { fixture, el, fill, accept, submit } = setup();
    fill();
    accept();
    submit();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/v1/public/signups')
      .flush(
        { status: 422, title: 'Regra de negócio', detail: 'Muitas tentativas de cadastro. Aguarde um pouco e tente de novo.', code: 'SIGNUP_RATE_LIMITED' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Muitas tentativas');
  });
});
