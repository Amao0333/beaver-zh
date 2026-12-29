import { uiText } from '../../src/utils/uiText';
import { atom, type Getter, type Setter } from 'jotai';
import { activeRunAtom, currentThreadIdAtom } from '@beaver/agent-core/run-state/atoms';
import type { ChatDraft } from '../../src/services/threads/chatDrafts';
import { tryGetWindowRuntime } from '../runtime/windowRuntime';
import { userIdAtom } from './auth';
import { composerDraftAtom, hasComposerDraftAtom } from './messageComposition';
import { hydrateDraft, isFollowingMessageBox, toUnsentDraft, restoreUnsentDraftAtom, type HydratedDraft } from './unsentMessages';
import { sendingInShownChatAtom } from './messagesOnTheirWay';
import { shownSessionIdAtom } from './runActivity';
import { resolveLibraryRef } from '../../src/utils/libraryIdentity';
import { addPopupMessageAtom } from '../utils/popupMessageUtils';
import { hasSeenFeatureTip, readFeatureTipState } from '../utils/featureTipPrefs';
import { showFeatureTipAtom } from './featureTips';
import { searchableLibraryIdsAtom } from './profile';
import { chatDraftsAtom } from './threadList';

function shared(threadId: string, windowId: string): boolean {
    return !!Zotero.Beaver.agentRuns?.hasOtherView?.(threadId, windowId);
}

export function replyDraft(get: Getter, threadId: string): ChatDraft | undefined {
    const runtime = tryGetWindowRuntime();
    if (!runtime || shared(threadId, runtime.id)) return;
    return get(chatDraftsAtom).find(record => record.threadId === threadId);
}

export async function prepareDraft(record: ChatDraft) {
    const message = await Zotero.Beaver.db.chatDrafts.read(record);
    return message && hydrateDraft(message);
}

/** Capture the outgoing account before sign-out. A failed send already has an owner. */
export async function parkComposer(get: Getter, set?: Setter, win?: Window | null, current?: () => boolean): Promise<boolean> {
    const drafts = Zotero.Beaver?.db?.chatDrafts;
    const runtime = tryGetWindowRuntime(true);
    const userId = get(userIdAtom);
    if (!runtime || !userId || isFollowingMessageBox()) return true;
    const draft = get(composerDraftAtom);
    if (!get(hasComposerDraftAtom) && !draft.readerAction) return true;
    if (!draft.content.trim() && !draft.pills.length && !draft.readerAction && !draft.quotes.length &&
        !draft.items.length && !draft.collections.length && !draft.views.length && !draft.files.length) return true;
    const threadId = get(currentThreadIdAtom);
    const confirmDiscard = (text: string) => !!set && win !== null && Zotero.Prompt?.confirm({
        window: win ?? runtime.hostWindow, title: uiText('Leave without saving your draft?', "不保存草稿就离开？"), text,
        button0: uiText('Discard draft', "丢弃草稿"), button1: uiText('Cancel', "取消"), defaultButton: 1,
    }) === 0;
    if (threadId && shared(threadId, runtime.id)) {
        return confirmDiscard(uiText('This chat is open in another window. Reopen its sidebar if needed and switch chats there to keep this reply.', "此对话已在其他窗口打开。请在那个窗口重新打开侧栏并切换对话，以保留这条回复。"));
    }
    const destination = threadId && Zotero.Beaver.presence.isDeleted(threadId) ? null : threadId;
    if (destination && drafts?.list(userId).some(record => record.threadId === destination)) {
        return confirmDiscard(uiText('This chat already has a saved reply. Discard the text in this window and keep the saved reply?', "此对话已有保存的回复。丢弃当前窗口的文字并保留已保存的回复吗？"));
    }
    const saved = await drafts?.save(userId, destination, {
        ...toUnsentDraft(draft),
        sessionId: !threadId && (get(activeRunAtom) || get(sendingInShownChatAtom))
            ? get(shownSessionIdAtom) ?? undefined : undefined,
        files: [],
        fileKeys: draft.files.map(file => file.extKey),
    });
    if (!set) return !!saved;
    if (runtime.status === 'closing' || get(userIdAtom) !== userId) return false;
    if ((current && !current()) || get(composerDraftAtom) !== draft) {
        if (saved) drafts.take(saved);
        return false;
    }
    if (!saved) return confirmDiscard(uiText('Beaver couldn’t save your draft. Cancel to keep editing or copy it before leaving.', "Beaver 未能保存草稿。请取消后继续编辑，或先复制内容再离开。"));
    if (!hasSeenFeatureTip(readFeatureTipState(), 'chat-drafts')) set(showFeatureTipAtom, 'chat-drafts');
    return true;
}

/** Check current access after lookup, just before putting sources back in the box. */
export const restoreChatDraftAtom = atom(null, (get, set, { draft, items, readerItem }: HydratedDraft) => {
    const allowed = new Set(get(searchableLibraryIdsAtom));
    const available = (item: Zotero.Item) => !item.deleted && allowed.has(item.libraryID);
    const accessible = (ref: { library_ref?: string; library_id?: number }) => allowed.has(resolveLibraryRef(ref) ?? -1);
    const sources = items.filter(available);
    const collections = draft.collections.filter(accessible);
    const views = draft.views.filter(accessible);
    const quotes = (draft.quotes ?? []).filter(quote => accessible(quote.source));
    const reader = readerItem && available(readerItem) &&
        (draft.readerAction?.quoteId ? quotes.some(q => q.quote_id === draft.readerAction?.quoteId) : sources.includes(readerItem))
        ? readerItem : null;
    set(restoreUnsentDraftAtom, {
        draft: { ...draft, quotes, collections, views, automaticCollections: draft.automaticCollections.filter(accessible) },
        items: sources, readerItem: reader,
    });
    if (quotes.length < (draft.quotes?.length ?? 0) || sources.length < draft.items.length || draft.files.length < (draft.fileKeys?.length ?? 0) ||
        collections.length < draft.collections.length || views.length < draft.views.length || (draft.readerAction && !reader)) {
        set(addPopupMessageAtom, {
            id: 'draft-sources', type: 'warning', title: uiText('Some sources couldn’t be restored', "部分来源未能恢复"),
            text: uiText('Before sending, add any missing sources again or reselect the passage.', "发送前请重新添加缺少的来源，或重新选取原文。"),
            expire: false,
        });
    }
});
