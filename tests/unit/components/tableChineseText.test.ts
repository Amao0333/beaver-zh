import { describe, expect, it, vi } from 'vitest';
import { columnProblem, type DraftColumn } from '@beaver/agent-core/run-state/tableCardDraft';
import { fillButtonLabel, creditsText, pricingSentence, refillNotice } from '@beaver/agent-core/run-state/tableFillCopy';
import { tableText, tableUpdateNotice } from '../../../react/components/tables/tableText';

vi.mock('../../../src/utils/uiText', () => ({ uiLocale: 'zh-CN' }));

describe('Chinese table copy from the shared engine', () => {
    it('keeps item counts and the distinct rates for full text and abstracts', () => {
        expect(tableText(fillButtonLabel(1234))).toBe('填充 1,234 行');
        expect(tableText(creditsText(0.05))).toBe('0.05 点');
        const text = pricingSentence({ prices: { document: 0.2, title_abstract: 0.05 }, documents: 6, title_abstract: 1 });
        expect(tableText(text)).toBe('阅读全文每项 0.2 点，仅读取标题和摘要每项 0.05 点。 表格填充与对话分开计费，失败的条目不扣点。');
        expect(tableText(refillNotice(5))).toContain('再试填 5 行');
    });

    it('keeps a user-defined column title intact when translating validation text', () => {
        const column: DraftColumn = { key: 'id', header: 'Trial: A', type: 'text', description: '', options: [] };
        expect(tableText(`${column.header}: ${columnProblem(column)}`)).toBe('Trial: A：请填写此列的问题。');
    });

    it('leaves the title of a source as entered, even when it matches a button', () => {
        const notice = tableUpdateNotice({
            new_items: [{ source: 's1', name: 'Create table', ids: ['u-A'] }],
            refresh_sources: ['s1'], new_documents: [],
        }, false);
        expect(notice.text).toBe('“Create table”新增 1 个条目');
    });
});
