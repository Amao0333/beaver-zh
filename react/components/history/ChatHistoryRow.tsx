import { uiText } from '../../../src/utils/uiText';
import { useProjectMenu } from '../projects/ProjectMenus';
import React from 'react';
import { useAtomValue } from 'jotai';
import Tooltip from '@beaver/agent-ui/primitives/Tooltip';
import { draftThreadIdsAtom } from '../../atoms/threadList';
import HistoryRow, { type HistoryRowAction, type HistoryRowDensity } from '@beaver/agent-ui/primitives/HistoryRow';
import type { MenuItem } from '@beaver/agent-ui/primitives/ContextMenu';
import type { RenameField } from '../../hooks/useRenameField';
import type { ThreadData } from '../../atoms/threads';
import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import { useThreadRowMarks } from '../../atoms/runActivity';
import { formatCompactTime } from '../../utils/formatCompactTime';
import { formatTimeAgo } from '../../utils/formatTimeAgo';
import { highlightMatch } from '../../utils/highlightMatch';
import ThreadRowMark from '../ThreadRowMark';
import DraftIcon from '../icons/DraftIcon';
import { DeleteIcon, EditIcon, PinIcon, PinOffIcon } from '../icons/icons';
import {
    copyChatLinkMenuItem,
    deleteChatMenuItem,
    openChatInBeaverWindow,
    openChatInWindowMenuItem,
    pinChatMenuItem,
    renameChatMenuItem,
} from './historyMenuItems';
import { menuDivider } from '../../utils/saveNoteMenu';

const UNNAMED_CHAT = uiText('Unnamed conversation', '未命名对话');

// Marks a chat created in a different Zotero install. Always says "Zotero" —
// a bare "account" would read as the user's Beaver account, which never
// differs here. A mismatch always implies a different profile (see
// `isThreadInstanceMismatch`), so one label covers every case.
const FOREIGN_THREAD_LABEL = uiText('Other Zotero profile', '其他 Zotero 个人资料');
const FOREIGN_THREAD_TITLE = uiText('Created in a different Zotero account or profile', '使用其他 Zotero 账号或个人资料创建');

export interface ChatHistoryRowProps {
    thread: ThreadData;
    density: HistoryRowDensity;
    /** `inline`: pin, rename and delete as icons; `menu`: a ⋯ button. */
    actions: 'menu' | 'inline';
    isCurrent: boolean;
    /** Search text to highlight in the title. */
    query?: string;
    pinPending: boolean;
    /** Shown in the separate Beaver window, where "Open in Beaver window" is moot. */
    inWindow?: boolean;
    /** Created in another Zotero profile (only listed while showing all profiles). */
    isForeign?: boolean;
    /** This row's title is being renamed. */
    renameField?: RenameField;
    renaming: boolean;
    onSelect: (thread: ThreadData) => void;
    onTogglePin: (thread: ThreadData) => void;
    onStartRename: (thread: ThreadData) => void;
    onRename: (thread: ThreadData, name: string) => void;
    onCancelRename: () => void;
    onDelete: (thread: ThreadData) => void;
}

/** One chat in a history list: the home footer, the chat list or the window sidebar. */
const ChatHistoryRow: React.FC<ChatHistoryRowProps> = ({
    thread,
    density,
    actions,
    isCurrent,
    query = '',
    pinPending,
    inWindow = false,
    isForeign = false,
    renameField,
    renaming,
    onSelect,
    onTogglePin,
    onStartRename,
    onRename,
    onCancelRename,
    onDelete,
}) => {
    const surfaceWindow = useSurfaceWindow();
    const hasDraft = useAtomValue(draftThreadIdsAtom).has(thread.id);
    const name = thread.name || UNNAMED_CHAT;
    const { status, unseen, words, attention } = useThreadRowMarks(thread);

    const age = density === 'compact' ? formatCompactTime(thread.updatedAt)
        : density === 'detailed' ? formatTimeAgo(thread.updatedAt)
        : null;
    const ariaLabel = [
        name,
        age,
        thread.isPinned && density !== 'nav' ? uiText('pinned', '已置顶') : null,
        hasDraft ? uiText('Draft reply', '回复草稿') : null,
        ...words,
        isForeign ? FOREIGN_THREAD_TITLE : null,
    ].filter(Boolean).join(', ');

    const beginRename = () => {
        renameField?.begin(name);
        onStartRename(thread);
    };
    const projectMenu = useProjectMenu(thread.id, thread.projectId);
    const menuItems = (): MenuItem[] => [
        renameChatMenuItem(beginRename),
        pinChatMenuItem(thread.isPinned, () => onTogglePin(thread), pinPending),
        ...projectMenu(),
        menuDivider('chat-row-open-divider'),
        ...(!inWindow ? [openChatInWindowMenuItem(() => openChatInBeaverWindow(thread.id, surfaceWindow))] : []),
        copyChatLinkMenuItem(thread.id),
        menuDivider('chat-row-delete-divider'),
        deleteChatMenuItem(() => onDelete(thread)),
    ];

    const quickActions: HistoryRowAction[] | undefined = actions === 'inline' ? [
        { label: thread.isPinned ? uiText('Unpin chat', '取消置顶') : uiText('Pin chat', '置顶对话'), icon: thread.isPinned ? PinOffIcon : PinIcon, onClick: () => onTogglePin(thread), loading: pinPending },
        { label: uiText('Rename chat', '重命名对话'), icon: EditIcon, onClick: beginRename },
        { label: uiText('Delete chat', '删除对话'), icon: DeleteIcon, onClick: () => onDelete(thread), danger: true },
    ] : undefined;

    return (
        <HistoryRow
            density={density}
            name={name}
            nameContent={query ? highlightMatch(name, query) : undefined}
            ariaLabel={ariaLabel}
            className={attention ? 'thread-name-attention' : undefined}
            markers={hasDraft || status || unseen ? (
                <>
                    {hasDraft && (
                        <Tooltip content={uiText('Draft reply', '回复草稿')} singleLine anchorDisplay="inline-flex">
                            <DraftIcon className="thread-draft-icon" />
                        </Tooltip>
                    )}
                    <ThreadRowMark status={status} unseen={unseen} />
                </>
            ) : undefined}
            meta={density === 'compact' ? age : undefined}
            secondary={density === 'detailed' ? (
                <>
                    <span className="truncate">{age}</span>
                    {isCurrent && <span className="font-color-secondary font-semibold">{uiText('(current chat)', '（当前对话）')}</span>}
                    {isForeign && <span className="history-row-badge" title={FOREIGN_THREAD_TITLE}>{FOREIGN_THREAD_LABEL}</span>}
                </>
            ) : undefined}
            current={isCurrent}
            onOpen={() => onSelect(thread)}
            // Only where a click leaves the row in place: elsewhere it opens the
            // chat and the list goes away.
            onStartRename={density === 'nav' ? beginRename : undefined}
            rename={renaming ? { field: renameField, onCommit: next => onRename(thread, next), onCancel: onCancelRename } : null}
            menuItems={menuItems}
            menuLabel={uiText(`Actions for ${name}`, `「${name}」的操作`)}
            quickActions={quickActions}
            showMore
            // Inline, only the pin button waits; a ⋯ row waits as a whole.
            busy={!quickActions && pinPending}
            rowAttributes={{ 'data-thread-id': thread.id }}
        />
    );
};

export default ChatHistoryRow;
