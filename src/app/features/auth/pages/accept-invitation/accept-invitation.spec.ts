import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AppConfigService } from '../../../../core/config/app-config.service';
import { SharedModule } from '../../../../shared/shared-module';
import { AcceptInvitation } from './accept-invitation';

describe('AcceptInvitation', () => {
    let http: HttpTestingController;

    function setup(token: string | null) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [AcceptInvitation],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: AppConfigService, useValue: { apiBaseUrl: '/api/v1' } },
                {
                    provide: ActivatedRoute,
                    useValue: { snapshot: { queryParamMap: new Map(token ? [['token', token]] : []) } },
                },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        const fixture = TestBed.createComponent(AcceptInvitation);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement, navigate };
    }

    function fill(el: HTMLElement, password: string, confirm: string) {
        const set = (id: string, value: string) => {
            const input = el.querySelector<HTMLInputElement>(id)!;
            input.value = value;
            input.dispatchEvent(new Event('input'));
        };
        set('#nova-senha', password);
        set('#confirmar-senha', confirm);
    }

    const submit = (el: HTMLElement) =>
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

    afterEach(() => http.verify());

    it('removes the token from the address bar as soon as the page opens', () => {
        const { navigate } = setup('abc');
        expect(navigate).toHaveBeenCalledWith([], { queryParams: {}, replaceUrl: true });
    });

    it('shows a clear message when the link has no token', () => {
        const { el } = setup(null);
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('incompleto');
        expect(el.querySelector('form')).toBeNull();
    });

    it('does not call the API when the passwords differ', () => {
        const { fixture, el } = setup('abc');
        fill(el, 'senha-segura-123', 'outra-coisa');
        submit(el);
        fixture.detectChanges();
        expect(el.querySelector('.field-error')?.textContent).toContain('iguais');
    });

    it('sends token and password and shows the success state', () => {
        const { fixture, el } = setup('abc');
        fill(el, 'senha-segura-123', 'senha-segura-123');
        submit(el);

        const req = http.expectOne('/api/v1/public/invitations/accept');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({ token: 'abc', password: 'senha-segura-123' });
        req.flush(null, { status: 204, statusText: 'No Content' });
        fixture.detectChanges();

        expect(el.textContent).toContain('Seu acesso foi criado');
        expect(el.querySelector('form')).toBeNull();
    });

    it('shows the server message when the invitation is refused', () => {
        const { fixture, el } = setup('abc');
        fill(el, 'senha-segura-123', 'senha-segura-123');
        submit(el);

        http.expectOne('/api/v1/public/invitations/accept').flush(
            { detail: 'Convite já utilizado.', code: 'INVITATION_ALREADY_USED' },
            { status: 409, statusText: 'Conflict' },
        );
        fixture.detectChanges();

        expect(el.querySelector('[role="alert"]')?.textContent).toContain('Convite já utilizado.');
    });
});
