import { TestBed } from '@angular/core/testing';
import { AppConfigService } from './app-config.service';

describe('AppConfigService', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubConfig(body: unknown, ok = true) {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => body }));
  }

  it('usa os padrões quando não há config.json', async () => {
    stubConfig({}, false);
    const service = TestBed.inject(AppConfigService);
    await service.load();
    expect(service.apiBaseUrl).toBe('/api/v1');
    expect(service.defaultGroupSlug).toBe('tqfc');
  });

  it('lê os valores válidos do config.json', async () => {
    stubConfig({ apiBaseUrl: '/api/v2/', defaultGroupSlug: 'outro-grupo' });
    const service = TestBed.inject(AppConfigService);
    await service.load();
    expect(service.apiBaseUrl).toBe('/api/v2');
    expect(service.defaultGroupSlug).toBe('outro-grupo');
  });

  it('ignora URL absoluta (quebraria o CSRF) e slug inválido', async () => {
    stubConfig({ apiBaseUrl: 'https://outro.site/api', defaultGroupSlug: 'A B' });
    const service = TestBed.inject(AppConfigService);
    await service.load();
    expect(service.apiBaseUrl).toBe('/api/v1');
    expect(service.defaultGroupSlug).toBe('tqfc');
  });
});
