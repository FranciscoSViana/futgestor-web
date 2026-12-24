import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { NotificationSettings } from '../../../../core/models/billing-notification';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { BillingRemindersPage } from './billing-reminders';

const URL = '/api/v1/g/tqfc/billing/notifications/settings';

const SETTINGS: NotificationSettings = {
    groupMessageEnabled: true,
    individualMessageEnabled: false,
    emailEnabled: true,
    smsEnabled: false,
    reminderOffsets: [-3, 0, 5],
    groupTemplate: null,
    individualTemplate: null,
    customized: false,
    updatedAt: '2026-12-24T10:00:00Z',
    updatedBy: 'sistema',
};

describe('BillingRemindersPage', () => {
    let http: HttpTestingController;

    function setup(settings = SETTINGS) {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [BillingRemindersPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(BillingRemindersPage);
        fixture.detectChanges();
        http.expectOne(URL).flush(settings);
        fixture.detectChanges();
        return { fixture, el: fixture.nativeElement as HTMLElement };
    }

    const type = (el: HTMLElement, selector: string, value: string) => {
        const field = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
        field.value = value;
        field.dispatchEvent(new Event('input'));
    };
    const saveButton = (el: HTMLElement) =>
        Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Salvar'))!;

    afterEach(() => http.verify());

    it('já traz a mensagem sugerida preenchida, com os campos em palavras e a prévia com exemplo', () => {
        const { el } = setup();
        expect(el.querySelector<HTMLInputElement>('#dias')!.value).toBe('-3, 0, 5');
        const group = el.querySelector<HTMLTextAreaElement>('#texto-grupo')!.value;
        expect(group).toContain('[Quantidade de cobranças]');
        expect(group).not.toContain('{');
        expect(el.textContent).toContain('3 dias antes do vencimento, no dia do vencimento, 5 dias depois do vencimento');
        expect(el.textContent).toContain('R$ 180,00');
    });

    it('salva a sugestão sem alterar como null e preserva e-mail', () => {
        const { fixture, el } = setup();
        type(el, '#dias', '5, 0, -3');
        fixture.detectChanges();
        saveButton(el).click();
        const req = http.expectOne((r) => r.method === 'PUT' && r.url === URL);
        expect(req.request.body).toEqual({
            groupMessageEnabled: true,
            individualMessageEnabled: false,
            emailEnabled: true,
            smsEnabled: false,
            reminderOffsets: [-3, 0, 5],
            groupTemplate: null,
            individualTemplate: null,
        });
        req.flush({ ...SETTINGS, customized: false });
        fixture.detectChanges();
        expect(el.textContent).toContain('Configurações salvas.');
    });

    it('o botão encaixa o campo no texto e o texto vai ao back no formato técnico', () => {
        const { fixture, el } = setup();
        type(el, '#texto-individual', 'Oi ');
        fixture.detectChanges();
        const area = el.querySelector<HTMLTextAreaElement>('#texto-individual')!;
        area.setSelectionRange(3, 3);
        const chip = Array.from(el.querySelectorAll('.chip')).find((b) => b.textContent?.includes('+ Nome')) as HTMLElement;
        chip.click();
        fixture.detectChanges();
        expect(area.value).toBe('Oi [Nome]');
        expect(el.textContent).toContain('Oi Ana');

        saveButton(el).click();
        const req = http.expectOne((r) => r.method === 'PUT');
        expect(req.request.body.individualTemplate).toBe('Oi {nome}');
        req.flush(SETTINGS);
    });

    it('mostra o texto salvo do gestor com os campos em palavras', () => {
        const { el } = setup({ ...SETTINGS, groupTemplate: 'Faltam {quantidade} pagamentos ({total}).' });
        expect(el.querySelector<HTMLTextAreaElement>('#texto-grupo')!.value).toBe(
            'Faltam [Quantidade de cobranças] pagamentos ([Total em aberto]).',
        );
    });

    it('não deixa salvar com dias inválidos, campo desconhecido ou chaves no texto', () => {
        const { fixture, el } = setup();
        type(el, '#dias', 'abc');
        fixture.detectChanges();
        expect(saveButton(el).disabled).toBe(true);
        expect(el.textContent).toContain('Informe de 1 a 6 números');

        type(el, '#dias', '0');
        type(el, '#texto-individual', 'Oi [Apelido]');
        fixture.detectChanges();
        expect(saveButton(el).disabled).toBe(true);
        expect(el.textContent).toContain('[Apelido]');

        type(el, '#texto-individual', 'Oi {nome}');
        fixture.detectChanges();
        expect(el.textContent).toContain('Não use chaves');
    });

    it('a mensagem do grupo não aceita [Nome]', () => {
        const { fixture, el } = setup();
        type(el, '#texto-grupo', 'Oi [Nome]');
        fixture.detectChanges();
        expect(saveButton(el).disabled).toBe(true);
        expect(el.textContent).toContain('não pode citar nomes');
    });

    it('"Voltar à mensagem sugerida" restaura o texto', () => {
        const { fixture, el } = setup();
        type(el, '#texto-grupo', 'outro texto');
        fixture.detectChanges();
        const btn = Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.includes('mensagem sugerida'))[0];
        btn.click();
        fixture.detectChanges();
        expect(el.querySelector<HTMLTextAreaElement>('#texto-grupo')!.value).toContain('lembrete');
    });

    it('mostra o motivo quando o back recusa', () => {
        const { fixture, el } = setup();
        saveButton(el).click();
        http.expectOne((r) => r.method === 'PUT').flush(
            { detail: 'Informe de 1 a 6 dias de lembrete.', code: 'NOTIFICATION_OFFSETS_INVALID' },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain('dias de lembrete');
    });
});
