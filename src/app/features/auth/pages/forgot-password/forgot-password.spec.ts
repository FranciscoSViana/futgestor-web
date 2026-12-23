import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AppConfigService } from '../../../../core/config/app-config.service';
import { SharedModule } from '../../../../shared/shared-module';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule, RouterModule.forRoot([])],
            declarations: [ForgotPassword],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: AppConfigService, useValue: { apiBaseUrl: '/api/v1' } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(ForgotPassword);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, value: string) => {
        const input = el.querySelector<HTMLInputElement>('#email-recuperacao')!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = (el: HTMLElement) =>
        el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

    afterEach(() => http.verify());

    it('does not call the API with an invalid e-mail', () => {
        const { fixture, el } = setup();
        type(el, 'isso-nao-e-email');
        submit(el);
        fixture.detectChanges();
        expect(el.querySelector('.field-error')?.textContent).toContain('e-mail válido');
    });

    it('sends the e-mail and always shows the same neutral confirmation', () => {
        const { fixture, el } = setup();
        type(el, ' ana@exemplo.com ');
        submit(el);

        const req = http.expectOne('/api/v1/public/password-reset/request');
        expect(req.request.body).toEqual({ email: 'ana@exemplo.com' });
        req.flush(null, { status: 202, statusText: 'Accepted' });
        fixture.detectChanges();

        expect(el.querySelector('[role="status"]')?.textContent).toContain('Se este e-mail');
        expect(el.querySelector('form')).toBeNull();
    });

    it('shows a message when the server is unreachable', () => {
        const { fixture, el } = setup();
        type(el, 'ana@exemplo.com');
        submit(el);
        http.expectOne('/api/v1/public/password-reset/request').error(new ProgressEvent('error'));
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('conectar');
    });
});
