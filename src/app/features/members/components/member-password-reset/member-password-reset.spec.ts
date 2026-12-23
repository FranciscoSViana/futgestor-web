import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AppConfigService } from '../../../../core/config/app-config.service';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MemberPasswordReset } from './member-password-reset';

const MEMBER: Member = {
    id: 'm1',
    fullName: 'Ana Souza',
    phone: '98991234567',
    position: 'OUTFIELD',
    joinedOn: '2020-03-10',
    notes: null,
    status: 'ACTIVE',
    hasLogin: true,
};
const URL = '/api/v1/g/tqfc/members/m1/password-reset';

describe('MemberPasswordReset', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule],
            declarations: [MemberPasswordReset],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: AppConfigService, useValue: { apiBaseUrl: '/api/v1' } },
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(MemberPasswordReset);
        fixture.componentRef.setInput('member', MEMBER);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const buttons = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLButtonElement>('button'));
    const click = (el: HTMLElement, text: string) =>
        buttons(el).find((b) => b.textContent?.includes(text))!.click();

    afterEach(() => http.verify());

    it('starts closed with a single button', () => {
        const { el } = setup();
        expect(buttons(el)).toHaveLength(1);
        expect(buttons(el)[0].textContent).toContain('Redefinir senha');
    });

    it('generates a manual link and offers WhatsApp and copy', () => {
        const { fixture, el } = setup();
        click(el, 'Redefinir senha');
        fixture.detectChanges();
        click(el, 'Gerar link para repassar');

        const req = http.expectOne(URL);
        expect(req.request.body).toEqual({ channel: 'MANUAL' });
        req.flush({ channel: 'MANUAL', delivered: false, token: 'tok123', expiresAt: '2026-12-23T20:00:00Z' });
        fixture.detectChanges();

        expect(el.querySelector<HTMLInputElement>('input[readonly]')!.value).toContain('/redefinir-senha?token=tok123');
        expect(el.querySelector<HTMLAnchorElement>('a')!.href).toContain('https://wa.me/5598991234567');
    });

    it('sends by e-mail without ever showing the link to the manager', () => {
        const { fixture, el } = setup();
        click(el, 'Redefinir senha');
        fixture.detectChanges();
        click(el, 'Enviar por e-mail');

        const req = http.expectOne(URL);
        expect(req.request.body).toEqual({ channel: 'EMAIL' });
        req.flush({ channel: 'EMAIL', delivered: true, token: null, expiresAt: '2026-12-23T20:00:00Z' });
        fixture.detectChanges();

        expect(el.querySelector('input[readonly]')).toBeNull();
        expect(el.textContent).toContain('Link enviado');
    });

    it('shows the server message when the manual link is not allowed', () => {
        const { fixture, el } = setup();
        click(el, 'Redefinir senha');
        fixture.detectChanges();
        click(el, 'Gerar link para repassar');
        http.expectOne(URL).flush(
            { detail: 'Para esta conta o link só pode ser enviado direto ao titular. Escolha um canal de envio.' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('direto ao titular');
    });
});
