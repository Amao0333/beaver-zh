import { uiText } from '../../src/utils/uiText';
import { getCredentialGeneration } from '@beaver/agent-core/transport/credentials';
import { store } from '../store';
import { draftThreadIdsAtom } from '../atoms/threadList';
import { runActivityByThreadAtom } from '../atoms/runActivity';
import { getWindowRuntime } from '../runtime/windowRuntime';

/** Why a confirmed delete did not happen, for the user. */
function deleteFailureText(error: unknown): string {
    return (error as { code?: string } | null)?.code === 'thread_busy'
        ? uiText('This chat is still busy. Try again in a moment.', "此对话仍在处理中，请稍后重试。")
        : uiText('Beaver could not delete this chat. Try again later.', "Beaver 无法删除此对话，请稍后重试。");
}

/**
 * Asks the user to confirm, then deletes the chat. A chat that is still
 * responding is stopped first, and the dialog says so. Every window that shows
 * the chat then opens a new one. Resolves to whether the chat was deleted.
 */
export async function confirmAndDeleteThread(threadId: string, win: Window): Promise<boolean> {
    const responding = store.get(runActivityByThreadAtom).has(threadId);
    const hasDraft = store.get(draftThreadIdsAtom).has(threadId);
    const buttonIndex = Zotero.Prompt.confirm({
        window: win,
        title: uiText('Delete chat?', "删除对话？"),
        text: hasDraft
            ? uiText(`Deleting this chat will ${responding ? 'stop the response and ' : ''}discard its draft reply on this device. This can’t be undone.`, `删除此对话将${responding ? '停止回复并' : ''}丢弃本设备上的回复草稿。此操作无法撤销。`)
            : responding
            ? uiText('Deleting this chat will stop the response. This can\'t be undone.', "删除对话会停止当前回复。此操作无法撤销。")
            : uiText('Are you sure you want to delete this chat? This action cannot be undone.', "确定删除此对话吗？此操作无法撤销。"),
        button0: responding ? uiText('Stop and delete', "停止并删除") : Zotero.Prompt.BUTTON_TITLE_YES,
        button1: responding ? Zotero.Prompt.BUTTON_TITLE_CANCEL : Zotero.Prompt.BUTTON_TITLE_NO,
        defaultButton: 1,
    });
    if (buttonIndex !== 0) return false;
    try {
        await Zotero.Beaver.threads.deleteThread(threadId, getWindowRuntime().id, getCredentialGeneration());
        return true;
    } catch (error) {
        console.error('Error deleting thread:', error);
        if (!win.closed) Zotero.alert(win, uiText('Chat not deleted', "未删除对话"), deleteFailureText(error));
        return false;
    }
}

/** Renames the chat. Blank names are ignored; failures are logged, not thrown. */
export async function renameThread(threadId: string, name: string): Promise<void> {
    const trimmed = name.trim();
    if (!threadId || !trimmed) return;
    try {
        await Zotero.Beaver.threads.renameThread(threadId, trimmed);
    } catch (error) {
        console.error('Error renaming thread:', error);
    }
}
