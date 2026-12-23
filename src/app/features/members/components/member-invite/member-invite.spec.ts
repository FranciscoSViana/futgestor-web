import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Member } from '../../../../core/models/member';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MemberInvite } from './member-invite';

const MEMBER: Member = {
    id: 'm1',
    fullName: 'Ana Souza',
    phone: '98991234567',
    position: 'OUTFIELD',
    joinedOn: '2020-03-10',
    notes: null,
    status: 'ACTIVE',
    hasLogin: false,
};

describe('MemberInvite', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, ReactiveFormsModule],
            declarations: [MemberInvite],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(MemberInvite);
        fixture.componentRef.setInput('member', MEMBER);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    afterEach(() => http.verify());

    function openAndSubmit(el: HTMLElement, email: string) {
        el.querySelector<HTMLButtonElement>('button')!.click();
        return () => {
            const input = el.querySelector<HTMLInputElement>('input[type="email"]')!;
            input.value = email;
            input.dispatchEvent(new Event('input'));
            el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
        };
    }

    it('starts closed with a single button', () => {
        const { el } = setup();
        expect(el.querySelector('form')).toBeNull();
        expect(el.querySelector('button')?.textContent).toContain('Convidar para o app');
    });

    it('does not call the API with an invalid e-mail', () => {
        const { fixture, el } = setup();
        const fillAndSend = openAndSubmit(el, 'isto-nao-e-email');
        fixture.detectChanges();
        fillAndSend();
        fixture.detectChanges();
        expect(el.querySelector('.field-error')?.textContent).toContain('e-mail válido');
    });

    it('issues the invitation linked to the member and shows link and WhatsApp button', () => {
        const { fixture, el } = setup();
        const fillAndSend = openAndSubmit(el, 'ana@exemplo.com');
        fixture.detectChanges();
        fillAndSend();

        const req = http.expectOne('/api/v1/g/tqfc/invitations');
        expect(req.request.body).toEqual({
            email: 'ana@exemplo.com',
            fullName: 'Ana Souza',
            role: 'MEMBER',
            memberId: 'm1',
        });
        req.flush({ invitationId: 'i1', token: 'tok123', expiresAt: '2026-12-29T15:00:00Z' });
        fixture.detectChanges();

        const link = el.querySelector<HTMLInputElement>('input[readonly]')!.value;
        expect(link).toBe(`${window.location.origin}/convite?token=tok123`);
        const whatsapp = el.querySelector<HTMLAnchorElement>('a[href^="https://wa.me/"]')!;
        expect(whatsapp.getAttribute('href')).toContain('https://wa.me/5598991234567?text=');
        expect(decodeURIComponent(whatsapp.getAttribute('href')!)).toContain('Oi, Ana!');
    });

    it('shows the server message when the member already has a login', () => {
        const { fixture, el } = setup();
        const fillAndSend = openAndSubmit(el, 'ana@exemplo.com');
        fixture.detectChanges();
        fillAndSend();

        http.expectOne('/api/v1/g/tqfc/invitations').flush(
            { detail: 'Este membro já tem uma conta vinculada.', code: 'MEMBER_ALREADY_LINKED' },
            { status: 409, statusText: 'Conflict' },
        );
        fixture.detectChanges();

        expect(el.querySelector('[role="alert"]')?.textContent).toContain('já tem uma conta');
        expect(el.querySelector('input[readonly]')).toBeNull();
    });
});
