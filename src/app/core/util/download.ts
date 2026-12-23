/** Entrega um arquivo em memória ao navegador como download. */
export function saveBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

/** Nome do arquivo no cabeçalho Content-Disposition; cai no `fallback` se não houver. */
export function fileNameOf(disposition: string | null, fallback: string): string {
    if (!disposition) {
        return fallback;
    }
    const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
    if (encoded) {
        try {
            return decodeURIComponent(encoded[1].trim());
        } catch {
            return fallback;
        }
    }
    const plain = /filename="?([^";]+)"?/i.exec(disposition);
    return plain ? plain[1].trim() : fallback;
}
