// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { atom, createStore, Provider } from 'jotai';
import { expect, it, vi } from 'vitest';

vi.mock('../../../../react/atoms/auth', () => ({ userAtom: atom(null), logoutAtom: atom(null) }));
vi.mock('../../../../react/atoms/profile', () => ({
    profileWithPlanAtom: atom(null), creditPlanAtom: atom({}), hasCreditPlanAtom: atom(false),
}));
vi.mock('../../../../react/atoms/ui', () => ({ activePreferencePageTabAtom: atom('general') }));
vi.mock('../../../../react/atoms/runStatusPopup', () => ({ runStatusPopupEnabledAtom: atom(false) }));
vi.mock('../../../../react/utils/noteEditorDiffPreview', () => ({ isDiffPreviewSupported: () => false }));
vi.mock('@beaver/agent-core/transport/clients/accountService', () => ({ accountService: {} }));
vi.mock('../../../../react/components/preferences/ActionsPreferenceSection', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/ApiKeysSection', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/AdvancedSection', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/PermissionsSection', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/LibraryAccessList', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/BackgroundProcessingSection', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/CloudFeaturesBanner', () => ({ default: () => null }));
vi.mock('../../../../react/components/preferences/BillingSection', () => ({ default: () => null, formatPlanName: () => '' }));

it('renders the Chinese settings and saves both controls independently of prompt language and citation navigation', async () => {
    const store = createStore();
    const values: Record<string, unknown> = {
        uiLanguage: 'zh-CN', preferredLanguage: 'de', keyboardShortcut: 'j',
        autoAddReaderHighlights: false, useTemporaryCitationAnnotations: true,
        readerExplainInCurrentChat: true,
    };
    const key = (path: string) => path.split('.').at(-1)!;
    const save = vi.fn((path: string, value: unknown) => {
        values[key(path)] = value;
        store.set(preferencesRevisionAtom, revision => revision + 1);
    });
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.stubGlobal('Zotero', { locale: 'en-US', Prefs: { get: (path: string) => values[key(path)] ?? false, set: save } });
    // The bundle reads its UI language when the first preference module loads.
    const { preferencesRevisionAtom } = await import('../../../../react/atoms/preferences');
    const container = document.createElement('div');
    const root = createRoot(container);
    try {
        const { default: Page } = await import('../../../../react/components/preferences/PreferencePage');
        await act(async () => root.render(createElement(Provider, { store }, createElement(Page))));
        expect(Array.from(container.querySelectorAll('[role=tab]'), tab => tab?.textContent)).toEqual([
            '常规', '搜索与文件', '权限', '套餐与用量', 'API 密钥', '快捷操作', '高级',
        ]);
        const toggle = container.querySelector<HTMLInputElement>('#beaver-auto-add-reader-highlights')!;
        const locale = container.querySelector<HTMLSelectElement>('#beaver-ui-language')!;
        expect(container.textContent).toContain('自动引用选中文字和高亮');
        expect(toggle.checked).toBe(false);
        expect(locale.value).toBe('zh-CN');
        act(() => toggle.click());
        expect(toggle.checked).toBe(true);
        expect(save).toHaveBeenCalledOnce();
        expect(save).toHaveBeenCalledWith('extensions.zotero.beaver.autoAddReaderHighlights', true, true);
        const title = container.querySelector<HTMLElement>(`[id="${toggle.getAttribute('aria-labelledby')}"]`)!;
        act(() => title.click());
        expect(toggle.checked).toBe(false);
        const explainToggle = container.querySelector<HTMLInputElement>('#beaver-reader-explain-in-current-chat')!;
        expect(container.textContent).toContain('「解释」不新建对话');
        expect(explainToggle.checked).toBe(true);
        act(() => explainToggle.click());
        expect(explainToggle.checked).toBe(false);
        expect(save).toHaveBeenCalledWith('extensions.zotero.beaver.readerExplainInCurrentChat', false, true);
        locale.value = 'en-US';
        act(() => { locale.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(values).toMatchObject({
            uiLanguage: 'en-US', preferredLanguage: 'de',
            autoAddReaderHighlights: false, useTemporaryCitationAnnotations: true,
            readerExplainInCurrentChat: false,
        });
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
});
