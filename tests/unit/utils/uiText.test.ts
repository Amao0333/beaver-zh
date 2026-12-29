import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { normalizeUiLanguage, resolveUiLanguage } from '../../../src/utils/uiText';

describe('local interface language', () => {
    afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

    it('identifies the fork independently and points Zotero to its own update manifest', () => {
        const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
        const { config } = json('../../../package.json');
        const manifest = json('../../../addon/manifest.json');
        const feed = json('../../../update.json');
        expect(config.addonName).toBe('Beaver ZH');
        expect(config.addonID).not.toBe('beaver@jlegewie.com');
        expect(manifest.applications.zotero.id).toBe('__addonID__');
        expect(manifest.applications.zotero.update_url).toBe('https://raw.githubusercontent.com/Amao0333/beaver-zh/HEAD/update.json');
        expect(Object.keys(feed.addons)).toEqual([config.addonID]);
        expect(feed.addons[config.addonID].updates).toBeInstanceOf(Array);
    });

    it('ships Chinese by default with opt-in automatic text attachments', () => {
        const prefs = readFileSync(new URL('../../../addon/prefs.js', import.meta.url), 'utf8');
        expect(prefs).toContain('pref("uiLanguage", "zh-CN");');
        expect(prefs).toContain('pref("autoAddReaderHighlights", false);');
        expect(normalizeUiLanguage('invalid')).toBe('zh-CN');
    });

    it('can follow Zotero or override it without changing reply language', () => {
        expect(resolveUiLanguage('auto', 'zh-Hans')).toBe('zh-CN');
        expect(resolveUiLanguage('auto', 'en-GB')).toBe('en-US');
        expect(resolveUiLanguage('zh-CN', 'en-US')).toBe('zh-CN');
        expect(resolveUiLanguage('en-US', 'zh-CN')).toBe('en-US');
    });

    it('uses the host locale when plugin defaults have not been registered', async () => {
        vi.resetModules();
        vi.stubGlobal('Zotero', { locale: 'en-US', Prefs: { get: () => undefined } });
        const { uiText } = await import('../../../src/utils/uiText');
        expect(uiText('General', '常规')).toBe('General');
    });

    it.each([['zh-CN', '常规'], ['en-US', 'General'], ['auto', '常规']])(
        'reads the %s UI choice at bundle startup', async (choice, label) => {
            vi.resetModules();
            const get = vi.fn(() => choice);
            vi.stubGlobal('Zotero', { locale: 'zh-CN', Prefs: { get } });
            const { uiText } = await import('../../../src/utils/uiText');
            expect(uiText('General', '常规')).toBe(label);
            expect(get).toHaveBeenCalledWith('extensions.zotero.beaver.uiLanguage', true);
            expect(get).toHaveBeenCalledOnce();
        },
    );
});
