import { Service } from '@angular/core';

interface RuntimeConfig {
    apiBaseUrl: string;
    defaultGroupSlug: string;
}

const DEFAULTS: RuntimeConfig = {
    apiBaseUrl: '/api/v1',
    defaultGroupSlug: 'tqfc',
};

/**
 * Configuração dinâmica: lida de /config.json na inicialização, sem rebuild.
 * apiBaseUrl precisa ser relativa (começar com "/") para o Angular enviar o cabeçalho CSRF.
 * Nada secreto entra aqui: o arquivo é público.
 */
@Service()
export class AppConfigService {
    private config: RuntimeConfig = DEFAULTS;

    get apiBaseUrl(): string {
        return this.config.apiBaseUrl;
    }

    get defaultGroupSlug(): string {
        return this.config.defaultGroupSlug;
    }

    async load(): Promise<void> {
        try {
            const response = await fetch('config.json', { cache: 'no-store' });
            if (!response.ok) {
                return;
            }
            const loaded = (await response.json()) as Partial<RuntimeConfig>;
            this.config = {
                apiBaseUrl: this.validBaseUrl(loaded.apiBaseUrl) ?? DEFAULTS.apiBaseUrl,
                defaultGroupSlug: this.validSlug(loaded.defaultGroupSlug) ?? DEFAULTS.defaultGroupSlug,
            };
        } catch {
            // Sem config.json (ou offline): segue com os padrões.
        }
    }

    private validBaseUrl(value: unknown): string | null {
        if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
            return null;
        }
        return value.replace(/\/+$/, '');
    }

    private validSlug(value: unknown): string | null {
        return typeof value === 'string' && /^[a-z0-9-]{1,60}$/.test(value) ? value : null;
    }
}
