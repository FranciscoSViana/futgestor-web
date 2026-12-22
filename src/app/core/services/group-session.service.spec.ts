import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from './group-session.service';

const SESSION = { groupId: 'g1', groupSlug: 'tqfc', fullName: 'Ana', role: 'MANAGER' };

describe('GroupSessionService', () => {
  let service: GroupSessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(GroupSessionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carrega o vínculo e identifica o gestor', () => {
    let result: unknown;
    service.load('tqfc').subscribe((value) => (result = value));
    http.expectOne('/api/v1/g/tqfc/me').flush(SESSION);
    expect(result).toEqual(SESSION);
    expect(service.isManager()).toBe(true);
  });

  it('reaproveita o vínculo já carregado do mesmo grupo', () => {
    service.load('tqfc').subscribe();
    http.expectOne('/api/v1/g/tqfc/me').flush(SESSION);
    service.load('tqfc').subscribe();
    http.expectNone('/api/v1/g/tqfc/me');
  });

  it('devolve null quando o grupo não existe ou não há acesso', () => {
    let result: unknown = 'pendente';
    service.load('outro').subscribe((value) => (result = value));
    http.expectOne('/api/v1/g/outro/me').flush(null, { status: 403, statusText: 'Forbidden' });
    expect(result).toBeNull();
    expect(service.current()).toBeNull();
  });
});
