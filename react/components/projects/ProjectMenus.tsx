import { uiText } from '../../../src/utils/uiText';
import React, { useCallback } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import type { MenuItem } from '@beaver/agent-ui/primitives/ContextMenu';
import MenuButton from '@beaver/agent-ui/primitives/MenuButton';
import { draftProjectIdAtom } from '../../atoms/messageComposition';
import { projectEditorAtom, projectsAtom, projectsFailedAtom, threadEntitiesAtom } from '../../atoms/threadList';
import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import { addPopupMessageAtom } from '../../utils/popupMessageUtils';
import { menuDivider } from '../../utils/saveNoteMenu';
import { ArrowDownIcon, CancelIcon, Folder02Icon, Icon, PlusSignIcon, TickIcon } from '../icons/icons';

function reloadProjects(open: boolean) {
    if (open) void Zotero.Beaver.threads.loadProjects(true);
}

export function ProjectPicker() {
    const projects = useAtomValue(projectsAtom);
    const failed = useAtomValue(projectsFailedAtom);
    const [id, select] = useAtom(draftProjectIdAtom);
    const edit = useSetAtom(projectEditorAtom);
    const label = projects.find(p => p.id === id)?.data.name ?? (id ? uiText('Project unavailable', '项目不可用') : uiText('Choose Project', '选择项目'));
    const choice = (value: string | null, name: string): MenuItem => ({
        label: name, role: 'menuitemradio', ariaChecked: value === id,
        onClick: () => select(value),
        customContent: (
            <span className="display-flex items-center gap-2 min-w-0 w-full">
                <Icon icon={value ? Folder02Icon : CancelIcon} className="flex-shrink-0" />
                <span className="truncate flex-1">{name}</span>
                {value === id && <Icon icon={TickIcon} className="flex-shrink-0" />}
            </span>
        ),
    });
    const items = projects.map(p => choice(p.id, p.data.name));
    if (failed) items.push({ label: uiText('Retry loading projects', '重新加载项目'), onClick: () => reloadProjects(true) });
    if (items.length) items.push(menuDivider('choose-project'));
    items.push({ label: uiText('New Project', '新建项目'), icon: PlusSignIcon, onClick: () => edit({ select: true }) },
        choice(null, uiText("Don’t work in a project", "不使用项目")));
    return (
        <MenuButton variant="ghost-secondary" className="home-actions-tray-button project-picker"
            ariaLabel={label} menuItems={items} toggleCallback={reloadProjects} width="235px" maxHeight="340px"
            customContent={<>
                <Icon icon={Folder02Icon} size={14} className="flex-shrink-0" />
                <span className="truncate">{label}</span>
                <Icon icon={ArrowDownIcon} size={10} className="flex-shrink-0" />
            </>} />
    );
}

/** Keep standing context discoverable after the home picker is gone. */
export function ChatProject({ threadId }: { threadId: string }) {
    const id = useAtomValue(threadEntitiesAtom).get(threadId)?.projectId;
    const project = useAtomValue(projectsAtom).find(p => p.id === id);
    const edit = useSetAtom(projectEditorAtom);
    if (!project) return null;
    return (
        <div className="display-flex px-3 pb-1 min-w-0">
            <button type="button" className="variant-ghost-secondary display-flex items-center gap-2 min-w-0 text-sm"
                title={uiText(`Project Settings — ${project.data.name}`, `项目设置 — ${project.data.name}`)} onClick={() => edit({ project })}>
                <Icon icon={Folder02Icon} size={14} className="flex-shrink-0" />
                <span className="truncate">{project.data.name}</span>
            </button>
        </div>
    );
}

/** The same actions in the open chat and every history row. */
export function useProjectMenu(threadId?: string | null, projectId?: string | null) {
    const projects = useAtomValue(projectsAtom);
    const edit = useSetAtom(projectEditorAtom);
    const notify = useSetAtom(addPopupMessageAtom);
    const win = useSurfaceWindow();
    return useCallback((): MenuItem[] => {
        if (!threadId) return [];
        const move = async (id: string | null) => {
            try {
                await Zotero.Beaver.threads.moveThread(threadId, id);
                const destination = projects.find(p => p.id === id);
                notify({ type: 'info', title: destination ? uiText(`Moved to ${destination.data.name}`, `已移至「${destination.data.name}」`) : uiText('Removed from project', '已从项目中移出') });
            } catch {
                reloadProjects(true);
                win.alert(uiText('Could not move this chat. Check the project list and try again.', '无法移动此对话。请检查项目列表后重试。'));
            }
        };
        const destinations = projects.filter(p => p.id !== projectId);
        const submenu: MenuItem[] = [];
        if (projectId) {
            const name = projects.find(p => p.id === projectId)?.data.name ?? uiText('Project unavailable', '项目不可用');
            submenu.push({
                label: name, isGroupHeader: true, onClick: () => {},
                customContent: <div className="display-flex flex-col">
                    <span>{uiText('Current', '当前项目')}</span><span className="truncate font-color-primary text-base">{name}</span>
                </div>,
            }, menuDivider('current-project'));
        }
        for (const p of destinations) submenu.push({ label: p.data.name, icon: Folder02Icon, onClick: () => void move(p.id) });
        const actions: MenuItem[] = [
            { label: uiText('New Project', '新建项目'), icon: PlusSignIcon, onClick: () => edit({ moveThreadId: threadId }) },
        ];
        if (projectId) actions.push({ label: uiText('Remove from Project', '从项目中移出'), icon: CancelIcon, onClick: () => void move(null) });
        if (destinations.length) submenu.push(menuDivider('project-actions'));
        submenu.push(...actions);
        // With only one project, keep removal reachable outside the disabled submenu.
        const disabled = !!projectId && !destinations.length;
        return [
            { label: projectId ? uiText('Change project', '更换项目') : uiText('Move to Project', '移至项目'), icon: Folder02Icon, disabled, submenu, onClick: () => {} },
            ...(disabled ? actions : []),
        ];
    }, [projects, edit, notify, win, threadId, projectId]);
}
