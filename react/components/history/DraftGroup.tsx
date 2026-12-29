import { uiText } from '../../../src/utils/uiText';
import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSetAtom, useStore } from 'jotai';
import HistoryRow, { type HistoryRowDensity } from '@beaver/agent-ui/primitives/HistoryRow';
import type { ChatDraft } from '../../../src/services/threads/chatDrafts';
import { deletedDraftsAtom } from '../../atoms/threadList';
import { newThreadAtom } from '../../atoms/threads';
import { draftSourceName } from '../../utils/draftSources';
import { eventManager } from '../../events/eventManager';
import { DeleteIcon } from '../icons/icons';
import DraftIcon from '../icons/DraftIcon';

const PREVIEW_LIMIT = 3;

interface Props {
    searching: boolean;
    drafts: ChatDraft[];
    density: HistoryRowDensity;
    groupClass?: string;
    labelClass: string;
    onOpened?: () => void;
}

function DraftRow({ record, density, onOpened, onDelete }: Pick<Props, 'density' | 'onOpened'> & {
    record: ChatDraft;
    onDelete: React.MouseEventHandler;
}) {
    const store = useStore();
    const text = record.preview;
    const [source, setSource] = useState('');
    useEffect(() => {
        if (text) return;
        let current = true;
        setSource('');
        void Zotero.Beaver.db.chatDrafts.read(record).then(message => message ? draftSourceName(message) : uiText('Source unavailable', '来源不可用')).then(label => {
            if (current) setSource(label);
        });
        return () => { current = false; };
    }, [record, text]);
    const name = text || source || uiText('Attached sources', '已添加的来源');

    const open = async () => {
        const navigation = await store.set(newThreadAtom, { resumeDraft: record });
        if (navigation === undefined) return;
        onOpened?.();
        eventManager.dispatch('focusInput', {});
    };

    return (
        <HistoryRow
            density={density}
            rowAttributes={{ 'data-draft-id': record.id }}
            name={name}
            ariaLabel={uiText(`Resume new chat draft, ${name}`, `继续编辑新对话草稿「${name}」`)}
            onOpen={open}
            quickActions={[{
                label: uiText('Delete draft', '删除草稿'),
                ariaLabel: uiText(`Delete draft: ${name}`, `删除草稿「${name}」`),
                icon: DeleteIcon,
                onClick: onDelete,
                danger: true,
            }]}
        />
    );
}

/** Unsent first messages shown above the chat list. */
export default function DraftGroup({ drafts, searching, density, onOpened, groupClass, labelClass }: Props) {
    const setDeleted = useSetAtom(deletedDraftsAtom);
    const [expanded, setExpanded] = useState(false);
    if (!drafts.length) return null;
    const visible = searching || expanded ? drafts : drafts.slice(0, PREVIEW_LIMIT);

    const discard = async (event: React.MouseEvent, records: ChatDraft[]) => {
        const doc = event.currentTarget.ownerDocument;
        if (records.length > 1 && Zotero.Prompt.confirm({
            window: doc.defaultView!,
            title: uiText('Clear all new chat drafts?', '清空所有新对话草稿？'),
            text: uiText(`This will delete all ${records.length} new chat drafts in this Zotero profile. Your saved replies will be kept.`, `将删除此 Zotero 个人资料中的全部 ${records.length} 份新对话草稿。已保存的回复将保留。`),
            button0: uiText('Clear all', '全部清空'),
            button1: Zotero.Prompt.BUTTON_TITLE_CANCEL,
            defaultButton: 1,
        }) !== 0) return;
        const drafts = Zotero.Beaver.db.chatDrafts;
        if (!await drafts.changeFirstMessages(records, 'discard')) return;
        const showUndo = () => setDeleted(previous => [...previous, ...records]);
        if (event.detail !== 0) return showUndo();
        // The next animation frame can run before React mounts the Undo button.
        flushSync(showUndo);
        doc.querySelector<HTMLButtonElement>('.draft-deleted button')?.focus();
    };

    return (
        <section className={`new-chat-drafts ${groupClass ?? ''}`} aria-label={uiText('New chat drafts', '新对话草稿')}>
            <div className={`${labelClass} display-flex items-center gap-2`}>
                {uiText('Drafts', '草稿')}
                <DraftIcon className="thread-draft-icon" />
                {!searching && drafts.length > 1 && (
                    <button type="button" className="draft-clear-all" aria-label={uiText('Clear all new chat drafts', '清空所有新对话草稿')}
                        onClick={event => discard(event, drafts)}>
                        {uiText('Clear all', '全部清空')}
                    </button>
                )}
            </div>
            {visible.map(record => (
                <DraftRow key={record.id} record={record} density={density} onOpened={onOpened}
                    onDelete={event => discard(event, [record])} />
            ))}
            {!searching && drafts.length > PREVIEW_LIMIT && (
                <button type="button" className="draft-toggle" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                    {expanded ? uiText('Show less', '收起') : uiText(`Show all (${drafts.length})`, `显示全部（${drafts.length}）`)}
                </button>
            )}
        </section>
    );
}
