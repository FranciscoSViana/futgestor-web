import { fileNameOf, saveBlob } from './download';

describe('download', () => {
    it('reads the file name from Content-Disposition, plain or UTF-8 encoded', () => {
        expect(fileNameOf('attachment; filename="cobrancas-2026-12.csv"', 'x.csv')).toBe('cobrancas-2026-12.csv');
        expect(fileNameOf("attachment; filename*=UTF-8''extrato%20Ana.pdf", 'x.pdf')).toBe('extrato Ana.pdf');
        expect(fileNameOf('attachment; filename=modelo.csv', 'x.csv')).toBe('modelo.csv');
    });

    it('falls back when there is no usable header', () => {
        expect(fileNameOf(null, 'padrao.csv')).toBe('padrao.csv');
        expect(fileNameOf('attachment', 'padrao.csv')).toBe('padrao.csv');
    });

    it('clicks a temporary link with the file name and cleans up', () => {
        const create = vi.fn(() => 'blob:abc');
        const revoke = vi.fn();
        Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
        let downloaded = '';
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
            downloaded = this.download;
        });
        saveBlob(new Blob(['a;b']), 'teste.csv');
        expect(downloaded).toBe('teste.csv');
        expect(click).toHaveBeenCalledOnce();
        expect(revoke).toHaveBeenCalledWith('blob:abc');
        expect(document.querySelector('a[download]')).toBeNull();
        click.mockRestore();
    });
});
