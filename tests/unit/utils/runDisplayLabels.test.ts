import { expect, it, vi } from 'vitest';
import { getRunErrorTitle } from '@beaver/agent-core/run-state/runErrorCopy';

it.each(['zh-CN', 'en-US'])('translates only Beaver activity and error labels in %s', async locale => {
    vi.resetModules();
    vi.stubGlobal('Zotero', { Prefs: { get: () => locale } });
    try {
        const { runActivityTitle, runActivitySuffix, runErrorTitle } = await import('../../../react/utils/runDisplayLabels');
        const zh = locale === 'zh-CN';
        expect(runActivityTitle('Reading: Reading: Limit Reached')).toBe(zh ? '阅读: Reading: Limit Reached' : 'Reading: Reading: Limit Reached');
        expect(runActivityTitle('Web search: no change needed')).toBe(zh ? '网页检索: no change needed' : 'Web search: no change needed');
        expect(runActivityTitle('References in Smith 2026')).toBe(zh ? '参考文献: Smith 2026' : 'References in Smith 2026');
        expect(runActivityTitle('My tool: Reading')).toBe('My tool: Reading');
        expect(runErrorTitle(getRunErrorTitle('llm_rate_limit'))).toBe(zh ? '请求过于频繁' : 'Rate Limit Exceeded');
        expect(runErrorTitle('Custom provider error')).toBe('Custom provider error');
        for (const [source, translated] of [
            ['(1 result)', '（1 条结果）'], ['(4 matches)', '（4 处匹配）'], ['(2 candidates)', '（2 个候选项）'],
            ['(3 of 6 found)', '（找到 3 条，共 6 条）'], ['(answered)', '（已回答）'], ['(custom)', '(custom)'],
        ]) expect(runActivitySuffix(source)).toBe(zh ? translated : source);
    } finally {
        vi.unstubAllGlobals();
        vi.resetModules();
    }
});
