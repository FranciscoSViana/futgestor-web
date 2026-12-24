import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { SignupService } from './signup.service';

describe('SignupService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });

  it('envia o pedido de cadastro para a API pública', () => {
    const body = {
      fullName: 'Ana Souza',
      email: 'ana@exemplo.com',
      password: 'senha-segura-123',
      groupName: 'Racha do Bairro',
      acceptedTerms: true,
    };
    TestBed.inject(SignupService).request(body).subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/public/signups');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush(null, { status: 202, statusText: 'Accepted' });
  });

  it('confirma o e-mail com o token e devolve o grupo criado', () => {
    let slug = '';
    TestBed.inject(SignupService)
      .confirm('abc')
      .subscribe((result) => (slug = result.groupSlug));
    const req = TestBed.inject(HttpTestingController).expectOne('/api/v1/public/signups/confirm');
    expect(req.request.body).toEqual({ token: 'abc' });
    req.flush({ groupSlug: 'racha', groupName: 'Racha' });
    expect(slug).toBe('racha');
  });
});
