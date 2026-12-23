import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { GroupSessionService } from '../../../../core/services/group-session.service';
import { SharedModule } from '../../../../shared/shared-module';
import { OpeningBalancesPage } from './opening-balances';

const IMPORT_URL = '/api/v1/g/tqfc/billing/opening-balances/import';
const VALID = {
    valid: true, confirmed: false, fileSha256: 'abc123', rows: 12, skipped: 2, debtCount: 3, creditCount: 1,
    totalDebt: 210, totalCredit: 50, errors: [],
};

describe('OpeningBalancesPage', () => {
    let http: HttpTestingController;

    function setup() {
        TestBed.configureTestingModule({
            imports: [SharedModule, RouterModule.forRoot([])],
            declarations: [OpeningBalancesPage],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: GroupSessionService, useValue: { current: signal({ groupSlug: 'tqfc' }), isManager: signal(true) } },
            ],
        });
        http = TestBed.inject(HttpTestingController);
        const fixture = TestBed.createComponent(OpeningBalancesPage);
        fixture.detectChanges();
        const el = fixture.nativeElement as HTMLElement;
        const chooseFile = () => {
            const input = el.querySelector<HTMLInputElement>('#sb-arquivo')!;
            const file = new File(['id;tipo;valor'], 'saldo.csv', { type: 'text/csv' });
            Object.defineProperty(input, 'files', { value: { item: () => file, length: 1 }, configurable: true });
            input.dispatchEvent(new Event('change'));
        };
        const setCutoff = (value: string) => {
            const input = el.querySelector<HTMLInputElement>('#sb-corte')!;
            input.value = value;
            input.dispatchEvent(new Event('change'));
        };
        const click = (text: string) => {
            Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === text)!.click();
            fixture.detectChanges();
        };
        const button = (text: string) =>
            Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === text)!;
        return { fixture, el, chooseFile, setCutoff, click, button };
    }

    afterEach(() => http.verify());

    it('only allows validating with a file and a cutoff on day 1', () => {
        const { fixture, el, chooseFile, setCutoff, button } = setup();
        expect(button('Validar arquivo').disabled).toBe(true);
        chooseFile();
        setCutoff('2026-12-15');
        fixture.detectChanges();
        expect(button('Validar arquivo').disabled).toBe(true);
        expect(el.querySelector('.field-error')?.textContent).toContain('dia 1');
        setCutoff('2026-12-01');
        fixture.detectChanges();
        expect(button('Validar arquivo').disabled).toBe(false);
    });

    it('validates without saving, shows the summary, then confirms with the file hash', () => {
        const { fixture, el, chooseFile, setCutoff, click } = setup();
        chooseFile();
        setCutoff('2026-12-01');
        fixture.detectChanges();
        click('Validar arquivo');
        const first = http.expectOne(IMPORT_URL);
        const body1 = first.request.body as FormData;
        expect(body1.get('confirm')).toBe('false');
        expect(body1.get('cutoffDate')).toBe('2026-12-01');
        expect(body1.get('expectedSha256')).toBeNull();
        first.flush(VALID);
        fixture.detectChanges();
        expect(el.textContent).toContain('Arquivo válido');
        expect(el.querySelector('.summary')!.textContent).toContain('210,00');

        click('Confirmar importação');
        const second = http.expectOne(IMPORT_URL);
        const body2 = second.request.body as FormData;
        expect(body2.get('confirm')).toBe('true');
        expect(body2.get('expectedSha256')).toBe('abc123');
        second.flush({ ...VALID, confirmed: true });
        fixture.detectChanges();
        expect(el.textContent).toContain('Saldo inicial gravado');
        expect(Array.from(el.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Confirmar importação')).toBe(false);
    });

    it('shows the per-line errors that the back returns with 422 and offers no confirmation', () => {
        const { fixture, el, chooseFile, setCutoff, click } = setup();
        chooseFile();
        setCutoff('2026-12-01');
        fixture.detectChanges();
        click('Validar arquivo');
        http.expectOne(IMPORT_URL).flush(
            { ...VALID, valid: false, errors: [{ line: 3, code: 'X', message: 'Valor inválido.' }, { line: 7, code: 'Y', message: 'Membro desconhecido.' }] },
            { status: 422, statusText: 'Unprocessable' },
        );
        fixture.detectChanges();
        expect(el.textContent).toContain('O arquivo tem erros');
        expect(el.querySelectorAll('.errors li').length).toBe(2);
        expect(el.querySelector('.errors')!.textContent).toContain('Linha 3');
        expect(Array.from(el.querySelectorAll('button')).some((b) => b.textContent?.trim() === 'Confirmar importação')).toBe(false);
    });

    it('shows a generic problem (a 422 without the import body) as an error message', () => {
        const { fixture, el, chooseFile, setCutoff, click } = setup();
        chooseFile();
        setCutoff('2026-12-01');
        fixture.detectChanges();
        click('Validar arquivo');
        http.expectOne(IMPORT_URL).flush({ detail: 'Data de corte inválida.' }, { status: 422, statusText: 'Unprocessable' });
        fixture.detectChanges();
        expect(el.querySelector('.alert')?.textContent).toContain('Data de corte inválida.');
    });

    it('downloads the template through the API', () => {
        const { fixture, click } = setup();
        Object.assign(URL, { createObjectURL: () => 'blob:t', revokeObjectURL: () => undefined });
        const anchor = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        click('Baixar modelo (CSV)');
        const req = http.expectOne('/api/v1/g/tqfc/billing/opening-balances/template');
        expect(req.request.method).toBe('GET');
        req.flush(new Blob(['id;nome']), { headers: { 'Content-Disposition': 'attachment; filename="saldo-inicial-modelo.csv"' } });
        fixture.detectChanges();
        expect(anchor).toHaveBeenCalledOnce();
        anchor.mockRestore();
    });
});
