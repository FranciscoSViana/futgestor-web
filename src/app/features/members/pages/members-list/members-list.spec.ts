import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { CollectionConsent, Member, MemberRole } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MembersList } from './members-list';
import { ReactiveFormsModule } from '@angular/forms';
import { MemberInvite } from '../../components/member-invite/member-invite';
import { MemberPasswordReset } from '../../components/member-password-reset/member-password-reset'; // NOVO

const member = (over: Partial<Member>): Member => ({
  id: 'm1',
  fullName: 'Ana Souza',
  phone: '(98) 99999-0000',
  position: 'OUTFIELD',
  joinedOn: '2020-03-10',
  notes: 'Paga sempre no dia 5',
  status: 'ACTIVE',
  hasLogin: false,
  ...over,
});

const MEMBERS = [
  member({}),
  member({ id: 'm2', fullName: 'Álvaro Lima', position: 'GOALKEEPER', phone: null, notes: null }),
  member({ id: 'm3', fullName: 'Carlos Dias', status: 'ON_LEAVE' }),
  member({ id: 'm4', fullName: 'Davi Alves', status: 'INACTIVE' }),
];

describe('MembersList', () => {
  let http: HttpTestingController;

  function setup(manager: boolean, roles: MemberRole[] = [], list: Member[] = MEMBERS, consents: CollectionConsent[] = []) { // ALTERADO
    TestBed.configureTestingModule({
      imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [MembersList, MemberInvite, MemberPasswordReset], // NOVO
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: GroupSessionService,
          useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(manager) },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MembersList);
    fixture.detectChanges();
    http.expectOne('/api/v1/g/tqfc/members').flush(list); // NOVO
    if (manager) { // NOVO
      http.expectOne('/api/v1/g/tqfc/members/roles').flush(roles); // NOVO
      http.expectOne('/api/v1/g/tqfc/members/collection-consents').flush(consents); // NOVO
    } // NOVO
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => http.verify());

  const isStatusCall = (req: { method: string; url: string }) =>
    req.method === 'POST' && req.url.endsWith('/status');

  const names = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('.member-name')).map((node) => node.textContent?.trim());

  it('mostra só os ativos por padrão, em ordem alfabética sem ligar para acento', () => {
    const { el } = setup(true);
    expect(names(el)).toEqual(['Álvaro Lima', 'Ana Souza']);
  });

  it('filtra por situação e busca por nome sem acento', () => {
    const { fixture, el } = setup(true);
    const buttons = Array.from(el.querySelectorAll<HTMLButtonElement>('.chip'));
    buttons.find((button) => button.textContent?.includes('Todos'))!.click();
    fixture.detectChanges();
    expect(names(el)).toHaveLength(4);

    const search = el.querySelector<HTMLInputElement>('#busca')!;
    search.value = 'alvaro';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(names(el)).toEqual(['Álvaro Lima']);
  });

  it('gestor vê telefone, observações e ações; membro comum não', () => {
    const manager = setup(true).el;
    expect(manager.textContent).toContain('(98) 99999-0000');
    expect(manager.textContent).toContain('Novo membro');
    expect(manager.textContent).toContain('Inativar');
    TestBed.resetTestingModule();

    const common = setup(false).el;
    expect(common.textContent).not.toContain('(98) 99999-0000');
    expect(common.textContent).not.toContain('Paga sempre no dia 5');
    expect(common.textContent).not.toContain('Novo membro');
    expect(common.textContent).not.toContain('Inativar');
  });

  it('inativar pede confirmação antes de chamar a API', () => {
    const { fixture, el } = setup(true);
    const click = (label: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('.member-actions button'))
        .find((button) => button.textContent?.trim() === label)!
        .click();

    click('Inativar');
    fixture.detectChanges();
    http.expectNone('/api/v1/g/tqfc/members/m2/status');

    click('Confirmar: Inativar');
    const req = http.expectOne(isStatusCall);
    expect(req.request.body).toEqual({ action: 'DEACTIVATE' });
    req.flush(member({ id: req.request.url.split('/').at(-2), fullName: 'Álvaro Lima', status: 'INACTIVE' }));
    fixture.detectChanges();
    expect(names(el)).toHaveLength(1);
  });

  it('mostra o motivo quando a API recusa a mudança', () => {
    const { fixture, el } = setup(true);
    el.querySelector<HTMLButtonElement>('.member-actions button')!.click();
    http
      .expectOne(isStatusCall)
      .flush({ detail: 'Operação não permitida.' }, { status: 422, statusText: 'Unprocessable' });
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Operação não permitida.');
  });

  it('offers the app invitation only to managers, for members without login who are not inactive', () => {
    const { el } = setup(true);
    // filtro padrão "Ativos": Ana e Álvaro (sem login)
    expect(el.querySelectorAll('app-member-invite').length).toBe(2);
  });

  it('hides the invitation button from ordinary members', () => {
    const { el } = setup(false);
    expect(el.querySelectorAll('app-member-invite').length).toBe(0);
  });

  const clickAction = (el: HTMLElement, label: string) => // NOVO
    Array.from(el.querySelectorAll<HTMLButtonElement>('.member-actions button')) // NOVO
      .find((button) => button.textContent?.trim() === label)! // NOVO
      .click(); // NOVO

  it('"Este cadastro sou eu" pede confirmação e vincula a conta do gestor', () => { // NOVO
    const { fixture, el } = setup(true); // NOVO
    clickAction(el, 'Este cadastro sou eu'); // NOVO
    fixture.detectChanges(); // NOVO
    http.expectNone((req) => req.url.endsWith('/link-me')); // NOVO

    clickAction(el, 'Confirmar: este cadastro sou eu'); // NOVO
    const req = http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/link-me')); // NOVO
    req.flush(member({ id: 'm2', fullName: 'Álvaro Lima', hasLogin: true })); // NOVO
    fixture.detectChanges(); // NOVO
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Álvaro Lima'); // NOVO
    expect(el.querySelectorAll('app-member-invite').length).toBe(1); // NOVO
  }); // NOVO

  it('mostra o motivo quando a conta já está vinculada a outro cadastro', () => { // NOVO
    const { fixture, el } = setup(true); // NOVO
    clickAction(el, 'Este cadastro sou eu'); // NOVO
    fixture.detectChanges(); // NOVO
    clickAction(el, 'Confirmar: este cadastro sou eu'); // NOVO
    http.expectOne((r) => r.url.endsWith('/link-me')).flush( // NOVO
      { detail: 'Sua conta já está vinculada a outro cadastro neste grupo.', code: 'ACCOUNT_ALREADY_LINKED' }, // NOVO
      { status: 409, statusText: 'Conflict' }, // NOVO
    ); // NOVO
    fixture.detectChanges(); // NOVO
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('já está vinculada'); // NOVO
  }); // NOVO

  it('cancelar a confirmação não chama a API', () => { // NOVO
    const { fixture, el } = setup(true); // NOVO
    clickAction(el, 'Este cadastro sou eu'); // NOVO
    fixture.detectChanges(); // NOVO
    clickAction(el, 'Cancelar'); // NOVO
    fixture.detectChanges(); // NOVO
    http.expectNone((req) => req.url.endsWith('/link-me')); // NOVO
    expect(el.textContent).toContain('Este cadastro sou eu'); // NOVO
  }); // NOVO

  it('membro comum não vê o botão de vincular', () => { // NOVO
    const { el } = setup(false); // NOVO
    expect(el.textContent).not.toContain('Este cadastro sou eu'); // NOVO
  }); // NOVO

  const WITH_LOGIN = [member({ id: 'm1', fullName: 'Ana Souza', hasLogin: true }), member({ id: 'm2', fullName: 'Bruno Lima', hasLogin: true })]; // NOVO
  const ROLES: MemberRole[] = [{ memberId: 'm1', role: 'MANAGER' }, { memberId: 'm2', role: 'MEMBER' }]; // NOVO

  it('mostra o selo "Gestor" e o botão certo para cada papel', () => { // NOVO
    const { el } = setup(true, ROLES, WITH_LOGIN); // NOVO
    expect(el.querySelectorAll('[data-role="MANAGER"]').length).toBe(1); // NOVO
    expect(el.textContent).toContain('Remover de gestor'); // NOVO
    expect(el.textContent).toContain('Tornar gestor'); // NOVO
  }); // NOVO

  it('promover pede confirmação e depois troca o papel na tela', () => { // NOVO
    const { fixture, el } = setup(true, ROLES, WITH_LOGIN); // NOVO
    clickAction(el, 'Tornar gestor'); // NOVO
    fixture.detectChanges(); // NOVO
    http.expectNone((req) => req.url.endsWith('/role')); // NOVO

    clickAction(el, 'Confirmar: tornar gestor'); // NOVO
    const req = http.expectOne((r) => r.method === 'PUT' && r.url === '/api/v1/g/tqfc/members/m2/role'); // NOVO
    expect(req.request.body).toEqual({ role: 'MANAGER' }); // NOVO
    req.flush({ memberId: 'm2', role: 'MANAGER' }); // NOVO
    fixture.detectChanges(); // NOVO
    expect(el.querySelectorAll('[data-role="MANAGER"]').length).toBe(2); // NOVO
  }); // NOVO

  it('mostra o motivo quando o back recusa rebaixar o último gestor', () => { // NOVO
    const { fixture, el } = setup(true, [{ memberId: 'm1', role: 'MANAGER' }], WITH_LOGIN); // NOVO
    clickAction(el, 'Remover de gestor'); // NOVO
    fixture.detectChanges(); // NOVO
    clickAction(el, 'Confirmar: remover de gestor'); // NOVO
    http.expectOne((r) => r.url.endsWith('/m1/role')).flush( // NOVO
      { detail: 'O grupo precisa ter ao menos um gestor.', code: 'LAST_MANAGER' }, // NOVO
      { status: 422, statusText: 'Unprocessable' }, // NOVO
    ); // NOVO
    fixture.detectChanges(); // NOVO
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('ao menos um gestor'); // NOVO
    expect(el.querySelectorAll('[data-role="MANAGER"]').length).toBe(1); // NOVO
  }); // NOVO

  it('membro comum não pede os papéis nem vê os botões', () => { // NOVO
    const { el } = setup(false, [], WITH_LOGIN); // NOVO
    expect(el.textContent).not.toContain('Tornar gestor'); // NOVO
    expect(el.querySelectorAll('[data-role="MANAGER"]').length).toBe(0); // NOVO
  }); // NOVO

  const consentBox = (el: HTMLElement, name: string): HTMLInputElement => { // NOVO
    const card = Array.from(el.querySelectorAll('li.member')).find((li) => li.textContent?.includes(name)); // NOVO
    return card!.querySelector<HTMLInputElement>('.consent input')!; // NOVO
  }; // NOVO

  it('mostra a caixa de autorização marcada só para quem autorizou e tem telefone', () => { // NOVO
    const { el } = setup(true, [], MEMBERS, [{ memberId: 'm1', whatsapp: true }]); // NOVO
    expect(consentBox(el, 'Ana Souza').checked).toBe(true); // NOVO
    // Álvaro não tem telefone: não há como autorizar. // NOVO
    expect(Array.from(el.querySelectorAll('li.member')).find((li) => li.textContent?.includes('Álvaro'))?.querySelector('.consent')).toBeNull(); // NOVO
  }); // NOVO

  it('marcar a caixa grava a autorização', () => { // NOVO
    const { fixture, el } = setup(true); // NOVO
    const box = consentBox(el, 'Ana Souza'); // NOVO
    expect(box.checked).toBe(false); // NOVO
    box.click(); // NOVO
    const req = http.expectOne((r) => r.method === 'PUT' && r.url === '/api/v1/g/tqfc/members/m1/collection-consent'); // NOVO
    expect(req.request.body).toEqual({ whatsapp: true }); // NOVO
    req.flush({ memberId: 'm1', whatsapp: true }); // NOVO
    fixture.detectChanges(); // NOVO
    expect(consentBox(el, 'Ana Souza').checked).toBe(true); // NOVO
  }); // NOVO

  it('se o back recusar, mostra o motivo e desmarca a caixa', () => { // NOVO
    const { fixture, el } = setup(true); // NOVO
    consentBox(el, 'Ana Souza').click(); // NOVO
    http.expectOne((r) => r.url.endsWith('/m1/collection-consent')).flush( // NOVO
      { detail: 'Cadastre o telefone do membro antes de autorizar a cobrança pelo WhatsApp.', code: 'PHONE_REQUIRED_FOR_CONSENT' }, // NOVO
      { status: 422, statusText: 'Unprocessable' }, // NOVO
    ); // NOVO
    fixture.detectChanges(); // NOVO
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Cadastre o telefone'); // NOVO
    expect(consentBox(el, 'Ana Souza').checked).toBe(false); // NOVO
  }); // NOVO

  it('membro comum não vê a caixa de autorização nem pede a lista', () => { // NOVO
    const { el } = setup(false); // NOVO
    expect(el.querySelector('.consent')).toBeNull(); // NOVO
  }); // NOVO
});
