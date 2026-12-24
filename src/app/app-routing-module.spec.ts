import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppRoutingModule } from './app-routing-module';
import { currentMonth } from './core/util/validators';

const membership = (slug: string, role = 'MANAGER') => ({ groupId: slug, groupSlug: slug, groupName: slug.toUpperCase(), role });
const user = (memberships: object[]) => ({ userId: 'u1', email: 'a@b.com', fullName: 'Ana', memberships });
const SESSION = { groupId: 'g1', groupSlug: 'tqfc', fullName: 'Ana', role: 'MANAGER' };

describe('AppRoutingModule (rotas reais com guards)', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppRoutingModule],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function respond(url: string, body: object | null, status = 200) {
    const request = await vi.waitFor(() => http.expectOne(url), { timeout: 4000 });
    request.flush(body, { status, statusText: String(status) });
  }

  /** O início do gestor busca membros, eventos e as cobranças do mês. */
  async function settleDashboard() {
    await respond('/api/v1/g/tqfc/members', []);
    await respond('/api/v1/g/tqfc/events', []);
    await respond(`/api/v1/g/tqfc/billing/months/${currentMonth()}/charges`, []);
  }

  it('sem sessão, a raiz mostra a página de apresentação', async () => { // NOVO
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/');
    await respond('/api/v1/auth/me', null, 401); // landingGuard
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.textContent).toContain('O grupo organizado, sem planilha.');
  });

  it('sem sessão, /login continua abrindo o login', async () => { // NOVO
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/login');
    await respond('/api/v1/auth/me', null, 401); // guestGuard
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeNativeElement?.textContent).toContain('Entrar no FutGestor');
  });

  it('sem sessão, /cadastro abre o formulário de cadastro', async () => { // NOVO
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/cadastro');
    await respond('/api/v1/auth/me', null, 401); // guestGuard
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/cadastro');
    expect(harness.routeNativeElement?.textContent).toContain('Criar meu grupo');
  });

  it('com um grupo só, a raiz entra direto nele', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/');
    await respond('/api/v1/auth/me', user([membership('tqfc')]));
    await respond('/api/v1/g/tqfc/me', SESSION);
    await navigation;
    await settleDashboard();

    expect(TestBed.inject(Router).url).toBe('/g/tqfc/dashboard');
  });

  it('com mais de um grupo, a raiz abre o seletor', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/');
    await respond('/api/v1/auth/me', user([membership('tqfc'), membership('veteranos', 'MEMBER')]));
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/grupos');
    expect(harness.routeNativeElement?.textContent).toContain('Escolha o grupo');
  });

  it('com sessão mas sem vínculo, mostra "sem acesso"', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/g/outro');
    await respond('/api/v1/auth/me', user([]));
    await respond('/api/v1/g/outro/me', null, 403);
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/sem-acesso?grupo=outro');
    expect(harness.routeNativeElement?.textContent).toContain('Sem acesso ao grupo');
  });

  it('um link para uma página do grupo sem sessão volta para ela depois do login', async () => {
    const harness = await RouterTestingHarness.create();
    const navigation = harness.navigateByUrl('/g/tqfc/billing');
    await respond('/api/v1/auth/me', null, 401); // authGuard
    await respond('/api/v1/auth/me', null, 401); // guestGuard do /login
    await navigation;

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fg%2Ftqfc%2Fbilling');
  });
});
