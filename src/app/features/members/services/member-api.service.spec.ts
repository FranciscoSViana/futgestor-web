import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { MemberApiService } from './member-api.service';

describe('MemberApiService', () => {
  let api: MemberApiService;
  let http: HttpTestingController;
  const current = signal<object | null>({ groupSlug: 'tqfc' });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GroupSessionService, useValue: { current } },
      ],
    });
    api = TestBed.inject(MemberApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista e consulta no grupo da sessão', () => {
    api.list().subscribe();
    http.expectOne({ method: 'GET', url: '/api/v1/g/tqfc/members' }).flush([]);
    api.get('m1').subscribe();
    http.expectOne({ method: 'GET', url: '/api/v1/g/tqfc/members/m1' }).flush({});
  });

  it('cadastra, edita e muda a situação', () => {
    const input = { fullName: 'Beto', phone: null, position: 'OUTFIELD' as const, joinedOn: null, notes: null };
    api.register(input).subscribe();
    expect(http.expectOne({ method: 'POST', url: '/api/v1/g/tqfc/members' }).request.body).toEqual(input);

    api.update('m1', { ...input, joinedOn: '2026-01-10' }).subscribe();
    http.expectOne({ method: 'PUT', url: '/api/v1/g/tqfc/members/m1' }).flush({});

    api.changeStatus('m1', 'PUT_ON_LEAVE').subscribe();
    const req = http.expectOne({ method: 'POST', url: '/api/v1/g/tqfc/members/m1/status' });
    expect(req.request.body).toEqual({ action: 'PUT_ON_LEAVE' });
  });

  it('linkMyAccount faz POST em /members/{id}/link-me', () => { // NOVO
    api.linkMyAccount('m1').subscribe(); // NOVO
    const req = http.expectOne({ method: 'POST', url: '/api/v1/g/tqfc/members/m1/link-me' }); // NOVO
    expect(req.request.body).toEqual({}); // NOVO
  }); // NOVO

  it('falha de forma clara se o grupo não foi carregado', () => {
    current.set(null);
    expect(() => api.list()).toThrow('Grupo não carregado.');
    current.set({ groupSlug: 'tqfc' });
  });

  it('lê os papéis e troca o papel de um membro', () => { // NOVO
    api.roles().subscribe(); // NOVO
    http.expectOne({ method: 'GET', url: '/api/v1/g/tqfc/members/roles' }).flush([]); // NOVO
    api.changeRole('m1', 'MANAGER').subscribe(); // NOVO
    const req = http.expectOne({ method: 'PUT', url: '/api/v1/g/tqfc/members/m1/role' }); // NOVO
    expect(req.request.body).toEqual({ role: 'MANAGER' }); // NOVO
    req.flush({ memberId: 'm1', role: 'MANAGER' }); // NOVO
  }); // NOVO
});
