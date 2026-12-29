import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../react/atoms/messageComposition', () => ({ currentMessageContentAtom: {} }));
vi.mock('../../../react/atoms/actions', () => ({ actionGroupsAtom: {}, resolveActionForStagingAtom: {} }));
vi.mock('../../../react/atoms/plusToolsGate', () => ({ allowActionStartAtom: {} }));
vi.mock('../../../react/ui/openPreferencesWindow', () => ({ openPreferencesWindow: vi.fn() }));
vi.mock('../../../react/components/icons/GroupIcon', () => ({ default: () => null }));

import { buildSlashMenuItems, searchNames } from '../../../react/hooks/useSlashMenu';
import type { ActionGroup } from '../../../react/utils/actionVisibility';
import type { Action } from '@beaver/agent-core/types/actions';
import { BUILTIN_ACTIONS } from '../../../react/types/builtinActions';

const builtin = (id: string) => BUILTIN_ACTIONS.find(action => action.id === id)!;

describe('slash menu search names', () => {
    it('finds an action by the short title its home button shows', () => {
        expect(searchNames(builtin('builtin-color-code'))).toContain('annotate');
        expect(searchNames(builtin('builtin-research-table'))).toContain('compare papers');
    });

    it('still finds it by its title and /command', () => {
        expect(searchNames(builtin('builtin-color-code'))).toEqual(expect.arrayContaining(['annotate with colors', 'color-code']));
    });

    it('finds the action that took over a retired command', () => {
        expect(searchNames(builtin('builtin-find-papers'))).toEqual(expect.arrayContaining(['discover', 'find-gaps']));
        expect(searchNames(builtin('builtin-find-similar'))).toEqual(expect.arrayContaining(['find related papers', 'find-similar', 'key-references']));
        expect(searchNames(builtin('builtin-summarize'))).not.toContain('discover');
    });
});

describe('slash menu group order', () => {
    const action = (id: string): Action => ({ id, title: id, text: 'prompt', targets: ['items'] });
    const group = (id: ActionGroup['id'], label: string, actionIds: string[]): ActionGroup => ({
        id,
        label,
        actions: actionIds.map(action),
        bind: () => ({}),
    });
    const handlers = { onSelect: vi.fn(), onCreateAction: vi.fn() };
    // In priority order, as computeActionGroups returns them.
    const groups = [
        group('selected', 'Nielsen et al. 2023', ['summarize', 'auto-tag']),
        group('collection', 'Social Robots', ['find-papers']),
        group('global', 'General', ['find-sources']),
    ];
    /** Labels in the order the user sees them; SearchMenu reverses a menu that opens above. */
    const shown = (position: 'above' | 'below', query = '', input = groups) => {
        const items = buildSlashMenuItems(input, query, position, handlers).map(item =>
            item.isDivider ? '---' : item.isGroupHeader ? `# ${item.label}` : item.label);
        return position === 'above' ? items.reverse() : items;
    };

    it('lists the selection first and the general actions last, under their own header', () => {
        expect(shown('below')).toEqual([
            '# Nielsen et al. 2023', 'summarize', 'auto-tag',
            '# Social Robots', 'find-papers',
            '# General', 'find-sources',
            '---', 'Create Action',
        ]);
    });

    it('puts the selection next to the input when the menu opens above it, headers above their actions', () => {
        expect(shown('above')).toEqual([
            'Create Action', '---',
            '# General', 'find-sources',
            '# Social Robots', 'find-papers',
            '# Nielsen et al. 2023', 'auto-tag', 'summarize',
        ]);
    });

    it('leaves the general actions unheaded when nothing is selected', () => {
        expect(shown('below', '', [groups[2]])).toEqual(['find-sources', '---', 'Create Action']);
    });

    it('keeps the header of each group that still matches the query', () => {
        expect(shown('below', 'find')).toEqual(['# Social Robots', 'find-papers', '# General', 'find-sources']);
        expect(shown('below', 'auto')).toEqual(['# Nielsen et al. 2023', 'auto-tag']);
    });

    it('binds a picked action to the group it was listed under', () => {
        const bind = vi.fn(() => ({ targetType: 'collection' as const }));
        const items = buildSlashMenuItems([{ ...groups[1], bind }], '', 'below', handlers);
        items.find(item => item.label === 'find-papers')!.onClick();
        expect(handlers.onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'find-papers' }), { targetType: 'collection' });
    });
});

describe('Chinese built-in actions', () => {
    it('localizes built-ins on both menu surfaces without changing prompts or command ids', async () => {
        vi.resetModules();
        vi.stubGlobal('Zotero', { locale: 'en-US', Prefs: { get: () => 'zh-CN' } });
        try {
            const { actionDisplay } = await import('../../../src/utils/actionDisplay');
            const { buildSlashMenuItems } = await import('../../../react/hooks/useSlashMenu');
            const { ALL_BUILTIN_ACTIONS } = await import('../../../react/types/builtinActions');
            for (const action of ALL_BUILTIN_ACTIONS) {
                const translated = actionDisplay(action);
                expect(translated.title).toMatch(/\p{Script=Han}/u);
                if (action.description) expect(translated.description).toMatch(/\p{Script=Han}/u);
                if (action.argumentHint) expect(translated.argumentHint).toMatch(/\p{Script=Han}/u);
                expect(translated.text).toBe(action.text);
                expect(translated.name).toBe(action.name);
            }
            const summary = builtin('builtin-summarize');
            const annotate = builtin('builtin-color-code');
            const group: ActionGroup = {
                id: 'reader', label: 'PDF', actions: [summary, annotate], bind: () => ({ targetType: 'attachment' }),
            };
            const onSelect = vi.fn();
            const menu = (query: string) => buildSlashMenuItems([group], query, 'below', { onSelect, onCreateAction: vi.fn() });
            expect(menu('').map(item => item.label)).toEqual(['PDF', '总结文献', '分色批注', '', '创建快捷操作']);
            expect(menu('summarize')[1].label).toBe('总结文献');
            expect(menu('color-code')[1].label).toBe('分色批注');
            menu('批注')[1].onClick();
            expect(onSelect).toHaveBeenCalledWith(annotate, { targetType: 'attachment' });
            expect(summary.title).toBe('Summarize');
            expect(actionDisplay({ ...summary, title: 'My summary' }).title).toBe('My summary');
            expect(actionDisplay({ ...summary, id: 'custom-summary' }).title).toBe('Summarize');
            expect(actionDisplay({ ...summary, argumentHint: 'My hint' }).argumentHint).toBe('My hint');
        } finally {
            vi.unstubAllGlobals();
            vi.resetModules();
        }
    });
});
