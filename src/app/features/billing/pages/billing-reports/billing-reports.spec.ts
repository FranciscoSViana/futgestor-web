import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { BillingReportsPage } from './billing-reports';

const BASE = '/api/v1/g/tqfc/billing/reports';

const DELINQUENCY = {
    asOf: '2027-01-15',
    totalOutstanding: 180,
    members: [
        { memberId: 'm1', memberName: 'Ana Souza', overdueCharges: 2, outstanding: 120, oldestDueDate: '2026-11-10', daysLate: 66 },
        { memberId: 'm2', memberName: 'Bruno Lima', overdueCharges: 1, outstanding: 60, oldestDueDate: '2027-01-14', daysLate: 1 },
    ],
};

const COLLECTION = {
    from: '2026-08',
    to: '2027-01',
    billed: 600,
    paid: 450,
    outstanding: 150,
    months: [
        { month: '2026-12', billed: 300, paid: 250, outstanding: 50, chargeCount: 5, cancelledCount: 1 },
        { month: '2027-01', billed: 300, paid: 200, outstanding: 100, chargeCount: 5, cancelledCount: 0 },
    ],
};

describe('BillingReportsPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [BillingReportsPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(BillingReportsPage);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const isDelinquency = (req: { method: string; url: string }) =>
        req.method === 'GET' && req.url === `${BASE}/delinquency`;
    const isCollection = (req: { method: string; url: string }) =>
        req.method === 'GET' && req.url === `${BASE}/collection`;

    afterEach(() => http.verify());

    it('mostra a inadimplência e a arrecadação por mês', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        expect(el.textContent).toContain('Ana Souza');
        expect(el.textContent).toContain('2 cobranças vencidas');
        expect(el.textContent).toContain('1 dia de atraso');
        expect(el.textContent).toContain('15/01/2027');
        expect(el.textContent).toContain('12/2026');
        expect(el.textContent).toContain('1 cancelada(s)');
    });

    it('pede a arrecadação dos últimos seis meses por padrão', () => {
        setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        const req = http.expectOne(isCollection);
        expect(req.request.params.get('from')).toMatch(/^\d{4}-\d{2}$/);
        expect(req.request.params.get('to')).toMatch(/^\d{4}-\d{2}$/);
        expect(req.request.params.get('from')! < req.request.params.get('to')!).toBe(true);
        req.flush(COLLECTION);
    });

    it('avisa quando ninguém está em atraso', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush({ asOf: '2027-01-15', totalOutstanding: 0, members: [] });
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();
        expect(el.textContent).toContain('Ninguém em atraso');
    });

    it('não chama a API com mês inicial depois do final', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        const from = el.querySelector<HTMLInputElement>('#de')!;
        from.value = '2099-01';
        from.dispatchEvent(new Event('change'));
        fixture.detectChanges();

        http.expectNone(isCollection);
        expect(el.textContent).toContain('não pode ser depois do final');
    });

    it('exporta o CSV com a data escolhida', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush(DELINQUENCY);
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();

        Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined });
        const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

        Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
            .find((button) => button.textContent?.trim() === 'Exportar CSV')!
            .click();
        const req = http.expectOne((r) => r.url === `${BASE}/delinquency/export`);
        expect(req.request.params.get('asOf')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        req.flush(new Blob(['x']), {
            headers: { 'Content-Disposition': 'attachment; filename="inadimplencia-2027-01-15.csv"' },
        });
        expect(anchor).toHaveBeenCalled();
        anchor.mockRestore();
    });

    it('mostra o motivo quando o back recusa', () => {
        const { fixture, el } = setup();
        http.expectOne(isDelinquency).flush({ detail: 'Sem permissão.' }, { status: 403, statusText: 'Forbidden' });
        http.expectOne(isCollection).flush(COLLECTION);
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('Sem permissão');
    });

    const MESSAGES = { // NOVO
        asOf: '2027-01-15', // NOVO
        memberCount: 2, // NOVO
        totalOutstanding: 180, // NOVO
        individualMessages: [ // NOVO
            { memberId: 'm1', memberName: 'Ana Souza', outstanding: 120, text: 'Oi Ana, falta R$ 120,00.' }, // NOVO
            { memberId: 'm2', memberName: 'Bruno Lima', outstanding: 60, text: 'Oi Bruno, falta R$ 60,00.' }, // NOVO
        ], // NOVO
    }; // NOVO
    const MEMBER_LIST = [ // NOVO
        { id: 'm1', fullName: 'Ana Souza', phone: '(98) 99999-0000' }, // NOVO
        { id: 'm2', fullName: 'Bruno Lima', phone: '(98) 98888-1111' }, // NOVO
    ]; // NOVO

    function prepare(fixture: { detectChanges: () => void }, el: HTMLElement, consents: { memberId: string; whatsapp: boolean }[]) { // NOVO
        http.expectOne(isDelinquency).flush(DELINQUENCY); // NOVO
        http.expectOne(isCollection).flush(COLLECTION); // NOVO
        fixture.detectChanges(); // NOVO
        const button = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Preparar cobranças'))!; // NOVO
        button.click(); // NOVO
        const messages = http.expectOne((r) => r.url === '/api/v1/g/tqfc/billing/notifications/messages'); // NOVO
        expect(messages.request.params.get('scope')).toBe('INDIVIDUAL'); // NOVO
        expect(messages.request.params.get('allOverdue')).toBe('true'); // NOVO
        messages.flush(MESSAGES); // NOVO
        http.expectOne('/api/v1/g/tqfc/members/collection-consents').flush(consents); // NOVO
        http.expectOne('/api/v1/g/tqfc/members').flush(MEMBER_LIST); // NOVO
        fixture.detectChanges(); // NOVO
    } // NOVO

    it('só busca mensagens e telefones quando o gestor pede', () => { // NOVO
        const { fixture } = setup(); // NOVO
        http.expectOne(isDelinquency).flush(DELINQUENCY); // NOVO
        http.expectOne(isCollection).flush(COLLECTION); // NOVO
        fixture.detectChanges(); // NOVO
        http.expectNone((r) => r.url.includes('/notifications/')); // NOVO
        http.expectNone('/api/v1/g/tqfc/members'); // NOVO
    }); // NOVO

    it('abre o WhatsApp só de quem autorizou e deixa copiar o texto dos demais', () => { // NOVO
        const { fixture, el } = setup(); // NOVO
        prepare(fixture, el, [{ memberId: 'm1', whatsapp: true }]); // NOVO

        const links = Array.from(el.querySelectorAll<HTMLAnchorElement>('a[href^="https://wa.me/"]')); // NOVO
        expect(links.length).toBe(1); // NOVO
        expect(links[0].href).toContain('https://wa.me/5598999990000?text='); // NOVO
        expect(decodeURIComponent(links[0].href)).toContain('Oi Ana, falta R$ 120,00.'); // NOVO
        expect(links[0].rel).toContain('noopener'); // NOVO
        expect(el.textContent).toContain('Não autorizou cobrança pelo WhatsApp.'); // NOVO
        expect(Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.includes('Copiar mensagem')).length).toBe(2); // NOVO
    }); // NOVO

    it('copia a mensagem para a área de transferência', async () => { // NOVO
        const writeText = vi.fn().mockResolvedValue(undefined); // NOVO
        Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true }); // NOVO
        const { fixture, el } = setup(); // NOVO
        prepare(fixture, el, []); // NOVO

        Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Copiar mensagem'))!.click(); // NOVO
        await fixture.whenStable(); // NOVO
        fixture.detectChanges(); // NOVO
        expect(writeText).toHaveBeenCalledWith('Oi Ana, falta R$ 120,00.'); // NOVO
        expect(el.textContent).toContain('Copiado!'); // NOVO
    }); // NOVO

    it('mostra o motivo quando o canal individual está desligado', () => { // NOVO
        const { fixture, el } = setup(); // NOVO
        http.expectOne(isDelinquency).flush(DELINQUENCY); // NOVO
        http.expectOne(isCollection).flush(COLLECTION); // NOVO
        fixture.detectChanges(); // NOVO
        Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Preparar cobranças'))!.click(); // NOVO
        http.expectOne((r) => r.url.endsWith('/notifications/messages')).flush( // NOVO
            { detail: 'Este canal está desligado nas configurações de lembrete.', code: 'NOTIFICATION_CHANNEL_DISABLED' }, // NOVO
            { status: 422, statusText: 'Unprocessable' }, // NOVO
        ); // NOVO
        http.match((r) => r.url.endsWith('/collection-consents') || r.url.endsWith('/members')); // NOVO
        fixture.detectChanges(); // NOVO
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('canal está desligado'); // NOVO
    }); // NOVO
});
