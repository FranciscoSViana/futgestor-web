import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AppConfigService } from '../../../../core/config/app-config.service';
import { SharedModule } from '../../../../shared/shared-module';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
    let http: HttpTestingController;

    function setup(token: string | null) {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [ResetPassword],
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
        const fixture = TestBed.createComponent(ResetPassword);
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

        const req = http.expectOne('/api/v1/public/password-reset/confirm');
        expect(req.request.body).toEqual({ token: 'abc', password: 'senha-segura-123' });
        req.flush(null, { status: 204, statusText: 'No Content' });
        fixture.detectChanges();

        expect(el.querySelector('[role="status"]')?.textContent).toContain('Senha alterada');
    });

    it('shows the server message when the link is invalid', () => {
        const { fixture, el } = setup('abc');
        fill(el, 'senha-segura-123', 'senha-segura-123');
        submit(el);
        http.expectOne('/api/v1/public/password-reset/confirm').flush(
            { detail: 'Link inválido, expirado ou já utilizado. Peça um novo.' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('Link inválido');
    });
});
