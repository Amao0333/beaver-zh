import { uiText } from '../../src/utils/uiText';
import { userAtom } from '../atoms/auth';
import { newThreadAtom } from '../atoms/threads';
import { threadNavigationSeqAtom } from '../atoms/threadNavigation';
import { isThreadListViewAtom } from '../atoms/ui';
import {
    addItemsToCurrentMessageItemsAtom, attachQuoteAtom, composerResetTokenAtom, hasComposerDraftAtom,
    isReaderLibrarySearchable, notifyReaderLibraryExcludedAtom, readerActionContextAtom,
} from '../atoms/messageComposition';
import { searchableLibraryIdsAtom } from '../atoms/profile';
import { sendWSMessageAtom } from '../atoms/agentRunAtoms';
import { eventManager } from '../events/eventManager';
import { useEventSubscription } from './useEventSubscription';
import { store } from '../store';
import { logger } from '@beaver/agent-core/platform/logger';
import { getPref } from '../../src/utils/prefs';
import { loadItemDisplayData } from '../../src/utils/zoteroDataLoading';
import { readerExplainMessage } from '../utils/readerExplainPrompt';
import { beginReaderActionThread } from '../utils/beginReaderActionThread';
import { getCurrentReader } from '../utils/readerUtils';
import { toQuoteAttachment } from '../types/attachments/converters';
import { addPopupMessageAtom } from '../utils/popupMessageUtils';

/** Ask adds to the current draft. Explain starts a new chat unless its preference reuses this one. */
export function useReaderSelectionActionHandler() {
    useEventSubscription('readerSelectionAction', async detail => {
        const { action, readerItemID, readerLocation } = detail;
        const user = store.get(userAtom);
        if (!user) return;
        eventManager.dispatch('toggleChat', { forceOpen: true, keepDraft: true });
        const reuseCurrentChat = action === 'explain' && getPref('readerExplainInCurrentChat') === true;
        const reader = { itemID: readerItemID };
        const allowed = () => isReaderLibrarySearchable(store.get(searchableLibraryIdsAtom), reader);
        if (!allowed()) {
            store.set(notifyReaderLibraryExcludedAtom, reader);
            return;
        }

        const navigation = store.get(threadNavigationSeqAtom);
        const draft = store.get(composerResetTokenAtom);
        try {
            const item = await Zotero.Items.getAsync(readerItemID);
            if (!item || !allowed()) return;
            await loadItemDisplayData([item]);
            if (navigation !== store.get(threadNavigationSeqAtom) || draft !== store.get(composerResetTokenAtom)
                || !allowed() || user.id !== store.get(userAtom)?.id) return;

            const quote = detail.text ? toQuoteAttachment(item, detail, 'manual', readerLocation?.contentKind) : null;
            if (detail.text && !quote) throw new Error('Unavailable quote source');
            if (action === 'explain' && !reuseCurrentChat) {
                if (!quote) return;
                const current = await beginReaderActionThread(options => store.set(newThreadAtom, { ...options, leaveUnsent: true }));
                if (!current?.() || !allowed() || user.id !== store.get(userAtom)?.id) return;
            }
            if (reuseCurrentChat) {
                if (!quote) return;
                // The reader lives outside the chat view: reveal the chat this reply goes to.
                store.set(isThreadListViewAtom, false);
            }
            // Sending owns the message box. Keep a draft the user has not sent yet:
            // Explain then stages the passage in it, for the user to send.
            const keepExistingDraft = reuseCurrentChat && store.get(hasComposerDraftAtom);

            const attached = quote ? store.set(attachQuoteAtom, quote) : null;
            if (!attached) void store.set(addItemsToCurrentMessageItemsAtom, [item]);
            // A reader in a separate window may have routed here while another
            // document is open. Keep that destination out of this command.
            const routed = getCurrentReader()?.itemID !== item.id;
            store.set(readerActionContextAtom, routed || action === 'explain'
                ? { item, quoteId: attached?.quote_id, location: readerLocation } : null);
            if (action === 'explain' && !keepExistingDraft) {
                const { prompt, origin } = readerExplainMessage(getPref('readerExplainPrompt'));
                await store.set(sendWSMessageAtom, prompt, { fromComposer: true, origin });
            } else {
                eventManager.dispatch('focusInput', {});
            }
        } catch (error) {
            logger(`useReaderSelectionActionHandler: ${error}`, 1);
            store.set(addPopupMessageAtom, { type: 'error', title: uiText('Unable to use this passage', "无法使用这段文字"), text: uiText('Reopen the source document and try again.', "请重新打开原文档后重试。"), expire: true });
        }
    }, []);
}
