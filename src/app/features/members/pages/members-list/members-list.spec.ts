import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MembersList } from './members-list';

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

  function setup(manager: boolean) {
    TestBed.configureTestingModule({
      imports: [SharedModule, RouterModule.forRoot([])],
      declarations: [MembersList],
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
    http.expectOne('/api/v1/g/tqfc/members').flush(MEMBERS);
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
});
