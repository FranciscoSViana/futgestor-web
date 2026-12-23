import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GroupSessionService } from '../../../core/services/group-session.service';
import { InvitationApiService } from './invitation-api.service';

describe('InvitationApiService', () => {
    function setup(slug: string | null) {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                {
                    provide: GroupSessionService,
                    useValue: { current: signal(slug ? { groupSlug: slug } : null) },
                },
            ],
        });
        return {
            service: TestBed.inject(InvitationApiService),
            http: TestBed.inject(HttpTestingController),
        };
    }

    it('posts the invitation to the group and returns the one-time token', () => {
        const { service, http } = setup('tqfc');
        let token = '';

        service
            .invite({ email: 'ana@x.com', fullName: 'Ana', role: 'MEMBER', memberId: 'm1' })
            .subscribe((issued) => (token = issued.token));

        const req = http.expectOne('/api/v1/g/tqfc/invitations');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({ email: 'ana@x.com', fullName: 'Ana', role: 'MEMBER', memberId: 'm1' });
        req.flush({ invitationId: 'i1', token: 'abc', expiresAt: '2026-12-29T12:00:00Z' });
        expect(token).toBe('abc');
        http.verify();
    });

    it('fails clearly when no group is loaded', () => {
        const { service } = setup(null);
        expect(() =>
            service.invite({ email: 'a@x.com', fullName: 'A', role: 'MEMBER', memberId: null }),
        ).toThrowError('Grupo não carregado.');
    });
});
