import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { currentMonth } from '../../../../core/util/validators';
import { Icon } from '../../../../shared/icon/icon';
import { SharedModule } from '../../../../shared/shared-module';
import { DashboardHome } from './dashboard-home';

const BASE = '/api/v1/g/tqfc';
const CHARGES = `${BASE}/billing/months/${currentMonth()}/charges`;

const charge = (over: object) => ({
  id: 'c1', memberId: 'm1', month: currentMonth(), dueDate: '2020-01-10', lines: [], total: 100,
  paidAmount: 0, outstanding: 100, status: 'OPEN', adjustsChargeId: null, ...over,
});
const member = (id: string, fullName: string) => ({
  id, fullName, phone: null, position: 'OUTFIELD', joinedOn: '2020-01-01', notes: null, status: 'ACTIVE', hasLogin: false,
});
const event = (id: string, title: string, date: string) => ({
  id, type: 'BARBECUE', title, date, totalCost: 450, participantCount: 3,
});

describe('DashboardHome', () => {
  let http: HttpTestingController;

  function setup(manager: boolean) {
    TestBed.configureTestingModule({
      imports: [SharedModule, Icon, RouterModule.forRoot([])],
      declarations: [DashboardHome],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: GroupSessionService,
          useValue: {
            current: signal({ groupSlug: 'tqfc', fullName: 'Ana Souza', role: manager ? 'MANAGER' : 'MEMBER' }),
            isManager: signal(manager),
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(DashboardHome);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => http.verify());

  it('gestor: mostra o resumo do mês, quem está em aberto e só eventos futuros', () => {
    const { fixture, el } = setup(true);
    http.expectOne(`${BASE}/members`).flush([member('m1', 'Bruno Lima'), member('m2', 'Caio Reis')]);
    http.expectOne(`${BASE}/events`).flush([event('e1', 'Churrasco de fim de ano', '2099-12-20'), event('e0', 'Jogo antigo', '2000-01-01')]);
    http.expectOne(CHARGES).flush([
      charge({ id: 'c1', memberId: 'm1', total: 100, paidAmount: 40, outstanding: 60, status: 'PARTIALLY_PAID' }),
      charge({ id: 'c2', memberId: 'm2', total: 100, paidAmount: 100, outstanding: 0, status: 'PAID' }),
      charge({ id: 'c3', memberId: 'm2', total: 50, paidAmount: 0, outstanding: 50, status: 'CANCELLED' }),
    ]);
    fixture.detectChanges();

    expect(el.textContent).toContain('Olá, Ana');
    expect(el.querySelector('.big')!.textContent).toContain('60,00'); // cancelada não conta
    expect(el.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('70'); // 140 de 200
    expect(el.textContent).toContain('Bruno Lima');
    expect(el.textContent).toContain('Atrasada');
    expect(el.textContent).not.toContain('Caio Reis'); // quitada/cancelada não aparece em "Em aberto"
    expect(el.textContent).toContain('Churrasco de fim de ano');
    expect(el.textContent).not.toContain('Jogo antigo');
  });

  it('gestor: sem pendências e sem eventos, mostra estados vazios', () => {
    const { fixture, el } = setup(true);
    http.expectOne(`${BASE}/members`).flush([]);
    http.expectOne(`${BASE}/events`).flush([]);
    http.expectOne(CHARGES).flush([]);
    fixture.detectChanges();

    expect(el.textContent).toContain('Nada em aberto');
    expect(el.textContent).toContain('Nenhum evento marcado');
    expect(el.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('0');
  });

  it('gestor: erro ao carregar o mês mostra aviso e permite tentar de novo', () => {
    const { fixture, el } = setup(true);
    http.expectOne(`${BASE}/members`).flush([]);
    http.expectOne(`${BASE}/events`).flush([]);
    http.expectOne(CHARGES).flush(null, { status: 500, statusText: 'Erro' });
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')!.textContent).toContain('resumo do mês');
    el.querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    http.expectOne(`${BASE}/members`).flush([]);
    http.expectOne(`${BASE}/events`).flush([]);
    http.expectOne(CHARGES).flush([]);
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('membro: mostra o próprio saldo e só as cobranças em aberto', () => {
    const { fixture, el } = setup(false);
    http.expectOne(`${BASE}/billing/me/statement`).flush({
      memberId: 'm1', totalCharged: 200, totalPaid: 140, totalOutstanding: 60, creditBalance: 0, entries: [],
      charges: [
        { id: 'c1', month: '2026-11', dueDate: '2020-01-10', total: 100, paidAmount: 40, outstanding: 60, status: 'PARTIALLY_PAID', adjustment: false },
        { id: 'c2', month: '2026-10', dueDate: '2020-01-10', total: 100, paidAmount: 100, outstanding: 0, status: 'PAID', adjustment: false },
      ],
    });
    fixture.detectChanges();

    expect(el.textContent).toContain('Meu saldo');
    expect(el.querySelector('.big')!.textContent).toContain('60,00');
    expect(el.textContent).toContain('Mensalidade 11/2026');
    expect(el.textContent).not.toContain('Mensalidade 10/2026');
    http.expectNone(`${BASE}/members`);
  });

  it('membro sem cadastro vinculado recebe a orientação certa', () => {
    const { fixture, el } = setup(false);
    http.expectOne(`${BASE}/billing/me/statement`).flush(
      { detail: 'x', code: 'MEMBER_NOT_LINKED' },
      { status: 404, statusText: 'Not Found' },
    );
    fixture.detectChanges();
    expect(el.textContent).toContain('não está vinculado');
  });
});
