import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, convertToParamMap, Router, RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { MemberForm } from './member-form';

describe('MemberForm', () => {
  let http: HttpTestingController;

  function setup(id: string | null) {
    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, RouterModule.forRoot([])],
      declarations: [MemberForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(MemberForm);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const type = (selector: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(selector)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    const submit = () => el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    return { fixture, el, type, submit };
  }

  afterEach(() => http.verify());

  it('não envia com o nome vazio', async () => {
    const { fixture, el, submit } = setup(null);
    submit();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Informe o nome');
  });

  it('cadastra com campos opcionais vazios como null', () => {
    const { type, submit } = setup(null);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    type('#nome', '  Beto Rocha ');
    submit();
    const req = http.expectOne({ method: 'POST', url: '/api/v1/g/tqfc/members' });
    expect(req.request.body).toEqual({
      fullName: 'Beto Rocha',
      phone: null,
      position: 'OUTFIELD',
      joinedOn: null,
      notes: null,
    });
    req.flush({});
    expect(navigate).toHaveBeenCalledWith(['/g', 'tqfc', 'members']);
  });

  it('na edição carrega o membro e exige a data de entrada', () => {
    const { fixture, el, type, submit } = setup('m1');
    http.expectOne('/api/v1/g/tqfc/members/m1').flush({
      id: 'm1', fullName: 'Ana', phone: null, position: 'GOALKEEPER', joinedOn: '2020-03-10',
      notes: null, status: 'ACTIVE', hasLogin: false,
    });
    fixture.detectChanges();
    expect(el.querySelector<HTMLInputElement>('#nome')!.value).toBe('Ana');
    expect(el.querySelector<HTMLSelectElement>('#posicao')!.value).toBe('GOALKEEPER');

    type('#entrada', '');
    submit();
    http.expectNone({ method: 'PUT', url: '/api/v1/g/tqfc/members/m1' });
  });
});
