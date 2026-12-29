import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { MenuItem } from '@beaver/agent-ui/primitives/ContextMenu';

vi.mock('jotai', () => ({
    useAtom: () => [null, vi.fn()],
    useAtomValue: (value: unknown) => value,
    useSetAtom: () => vi.fn(),
}));
vi.mock('../../../react/atoms/messageComposition', () => ({ draftProjectIdAtom: null }));
vi.mock('../../../react/atoms/threadList', () => ({
    projectsAtom: [{ id: 'lab', data: { name: 'New Project' } }],
    projectsFailedAtom: false,
    projectEditorAtom: {},
    threadEntitiesAtom: new Map([['chat', { projectId: 'lab' }]]),
}));
vi.mock('../../../react/utils/popupMessageUtils', () => ({ addPopupMessageAtom: {} }));
vi.mock('../../../react/runtime/SurfaceWindowContext', () => ({ useSurfaceWindow: () => ({}) }));
vi.mock('@beaver/agent-ui/primitives/MenuButton', () => ({
    default: ({ ariaLabel, menuItems }: { ariaLabel: string; menuItems: MenuItem[] }) =>
        [ariaLabel, ...menuItems.filter(item => !item.isDivider).map(item => item.label)].join('|'),
}));

it('translates project controls but preserves even a project named after a command', async () => {
    vi.stubGlobal('Zotero', { locale: 'en-US', Prefs: { get: () => 'zh-CN' } });
    try {
        const { ProjectPicker, ChatProject, useProjectMenu } = await import('../../../react/components/projects/ProjectMenus');
        expect(renderToStaticMarkup(createElement(ProjectPicker))).toBe('选择项目|New Project|新建项目|不使用项目');
        expect(renderToStaticMarkup(createElement(ChatProject, { threadId: 'chat' }))).toContain('项目设置 — New Project');
        function MoveMenu() {
            return useProjectMenu('chat', 'lab')().map(item => item.label).join('|');
        }
        expect(renderToStaticMarkup(createElement(MoveMenu))).toBe('更换项目|新建项目|从项目中移出');
    } finally {
        vi.unstubAllGlobals();
    }
});
