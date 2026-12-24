import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { MemberPrivacyPage, sameName } from './member-privacy';

const BASE = '/api/v1/g/tqfc';
const ANA = { id: 'a1b2c3d4-0000-0000-0000-000000000001', fullName: 'Ana Souza', phone: '86999998888', position: 'OUTFIELD', joinedOn: '2020-01-01', notes: null, status: 'ACTIVE', hasLogin: false };
const GONE = { ...ANA, id: 'a1b2c3d4-0000-0000-0000-000000000002', fullName: 'Membro anonimizado', phone: null, status: 'INACTIVE' };
const AUDIT = [{ id: 'x1', memberId: ANA.id, memberName: 'Ana Souza', action: 'EXPORT', performedBy: 'gestor@tqfc.dev', performedAt: '2026-12-24T10:00:00Z' }];

describe('sameName', () => {
    it('ignora maiúsculas e espaços repetidos, mas não aceita vazio', () => {
        expect(sameName('  ana   SOUZA ', 'Ana Souza')).toBe(true);
        expect(sameName('Ana', 'Ana Souza')).toBe(false);
        expect(sameName('', '')).toBe(false);
    });
});

describe('MemberPrivacyPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [MemberPrivacyPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(MemberPrivacyPage);
        fixture.detectChanges();
        http.expectOne(`${BASE}/members`).flush([ANA, GONE]);
        http.expectOne(`${BASE}/members/privacy-audit`).flush(AUDIT);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const button = (el: HTMLElement, text: string) =>
        Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(text)) as HTMLButtonElement;

    afterEach(() => http.verify());

    it('lista os membros, marca quem já foi anonimizado e mostra o histórico', () => {
        const { el } = setup();
        expect(el.textContent).toContain('Ana Souza');
        expect(el.textContent).toContain('Anonimizado');
        expect(el.textContent).toContain('Exportação de dados');
        expect(el.textContent).toContain('gestor@tqfc.dev');
        // Quem já foi anonimizado não tem o botão de anonimizar de novo.
        expect(Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.includes('Anonimizar…')).length).toBe(1);
    });

    it('exporta os dados num arquivo e atualiza o histórico', () => {
        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined });
        const { fixture, el } = setup();
        button(el, 'Exportar dados').click();
        http.expectOne(`${BASE}/members/${ANA.id}/personal-data`).flush({ memberId: ANA.id, fullName: 'Ana Souza', invitations: [] });
        http.expectOne(`${BASE}/members/privacy-audit`).flush(AUDIT);
        fixture.detectChanges();
        expect(el.textContent).toContain('Arquivo gerado');
    });

    it('só libera anonimizar com o nome digitado e mostra o saldo em aberto como aviso', () => {
        const { fixture, el } = setup();
        button(el, 'Anonimizar…').click();
        http.expectOne(`${BASE}/billing/members/${ANA.id}/statement`).flush({ memberId: ANA.id, totalOutstanding: 60, totalCharged: 60, totalPaid: 0, creditBalance: 0, charges: [], entries: [] });
        fixture.detectChanges();
        expect(el.textContent).toContain('Isso não pode ser desfeito');
        expect(el.textContent).toContain('em aberto');
        expect(button(el, 'Anonimizar definitivamente').disabled).toBe(true);

        const input = el.querySelector<HTMLInputElement>('#confirmar')!;
        input.value = 'ana souza';
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        expect(button(el, 'Anonimizar definitivamente').disabled).toBe(false);

        button(el, 'Anonimizar definitivamente').click();
        const req = http.expectOne(`${BASE}/members/${ANA.id}/anonymize`);
        expect(req.request.body).toEqual({ confirmName: 'ana souza' });
        req.flush({ memberId: ANA.id, anonymizedAt: '2026-12-24T10:00:00Z' });
        http.expectOne(`${BASE}/members`).flush([{ ...ANA, fullName: 'Membro anonimizado', status: 'INACTIVE', phone: null }, GONE]);
        http.expectOne(`${BASE}/members/privacy-audit`).flush(AUDIT);
        fixture.detectChanges();
        expect(el.textContent).toContain('Membro anonimizado. Essa ação não pode ser desfeita.');
        expect(el.querySelector('#confirmar')).toBeNull();
    });

    it('funciona mesmo se o extrato não carregar e "Cancelar" fecha o painel', () => {
        const { fixture, el } = setup();
        button(el, 'Anonimizar…').click();
        http.expectOne(`${BASE}/billing/members/${ANA.id}/statement`).flush({}, { status: 500, statusText: 'Erro' });
        fixture.detectChanges();
        expect(el.querySelector('#confirmar')).not.toBeNull();
        button(el, 'Cancelar').click();
        fixture.detectChanges();
        expect(el.querySelector('#confirmar')).toBeNull();
    });

    it('mostra o motivo quando o back recusa', () => {
        const { fixture, el } = setup();
        button(el, 'Anonimizar…').click();
        http.expectOne(`${BASE}/billing/members/${ANA.id}/statement`).flush({}, { status: 500, statusText: 'Erro' });
        fixture.detectChanges();
        const input = el.querySelector<HTMLInputElement>('#confirmar')!;
        input.value = 'Ana Souza';
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        button(el, 'Anonimizar definitivamente').click();
        http.expectOne(`${BASE}/members/${ANA.id}/anonymize`).flush(
            { detail: 'O nome digitado não confere com o do membro. Nada foi alterado.', code: 'ANONYMIZE_CONFIRMATION_MISMATCH' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('Nada foi alterado');
    });
});
