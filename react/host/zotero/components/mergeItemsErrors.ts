import { uiText } from '../../../../src/utils/uiText';
import { errorKeepsChange, type AgentAction } from '@beaver/agent-core/agents/agentActionTypes';
import { formatFieldName } from '../../../utils/fieldLabels';
import { isUnconfirmedAction } from './reviewChangeRows';

/**
 * User-facing wording for merge_items failures.
 *
 * The saved error is the message thrown by the merge service (or the backend's
 * wording for an apply it could not confirm). These helpers turn it into one
 * short line for the card and decide whether Retry can succeed. Known errors
 * are matched by code, with the message as a fallback: an apply that ran
 * through the backend's approval path keeps only the message.
 */

function errorCode(action: AgentAction): string | undefined {
    const code = (action.error_details as Record<string, unknown> | undefined)?.error_code;
    return typeof code === 'string' ? code : undefined;
}

/**
 * The records changed after the proposal was reviewed. The merge compares
 * against the proposal's snapshot, so retrying fails the same way every time;
 * only a new proposal helps: the surfaces offer Refresh instead of Retry.
 */
export function isStaleMergeProposal(action: AgentAction): boolean {
    if (action.action_type !== 'merge_items' || action.status !== 'error' || action.result_data != null)
        return false;
    const code = errorCode(action);
    return (
        code === 'stale_snapshot' ||
        code === 'snapshot_required' ||
        /changed since this merge was proposed|no reviewed snapshot/i.test(action.error_message ?? '')
    );
}

/** What changed, for item JSON keys that undo can report but that are not metadata fields. */
const CHANGE_PHRASES: Record<string, string> = {
    relations: uiText('Related items changed', "关联条目已更改"),
    deleted: uiText('A record was moved into or out of the Trash', "一条记录已移入或移出回收站"),
    parentItem: uiText('A note or attachment was moved', "有笔记或附件已被移动"),
    collections: uiText('Collections changed', "分类已更改"),
    tags: uiText('Tags changed', "标签已更改"),
};

/** Labels for the item JSON keys a stale merge can report that are not metadata fields. */
const STALE_KEY_LABELS: Record<string, string> = {
    relations: uiText('related items', "关联条目"),
    deleted: uiText('Trash status', "回收站状态"),
    parentItem: uiText('parent record', "父条目"),
    collections: 'collections',
    tags: 'tags',
    creators: 'creators',
};

const MAX_STALE_LABELS = 4;

/**
 * What changed since the proposal, as short labels, from the details a
 * refused merge records (`stale_changes`). Empty when they are not recorded:
 * an apply that ran through the backend keeps only the message.
 */
function staleChangeLabels(action: AgentAction): string[] {
    const changes = (action.error_details as Record<string, unknown> | undefined)?.stale_changes;
    if (!Array.isArray(changes)) return [];
    const labels = new Set<string>();
    for (const change of changes as Array<{ change?: string; fields?: unknown }>) {
        if (change?.change === 'added' || change?.change === 'removed') labels.add('notes, attachments or links');
        else if (Array.isArray(change?.fields))
            for (const field of change.fields)
                if (typeof field === 'string') labels.add(STALE_KEY_LABELS[field] ?? formatFieldName(field));
    }
    const all = [...labels];
    return all.length > MAX_STALE_LABELS
        ? [...all.slice(0, MAX_STALE_LABELS), uiText(`${all.length - MAX_STALE_LABELS} more`, `另有 ${all.length - MAX_STALE_LABELS} 项`)]
        : all;
}

function isUndoError(action: AgentAction): boolean {
    return errorCode(action) === 'undo_conflict' || /\bundo|undone\b/i.test(action.error_message ?? '');
}

function mergeErrorReason(message: string, code: string | undefined, staleLabels: string[] = []): string {
    const text = message.replace(/\s*Undo was not applied\.?\s*$/i, '').trim();
    const field = text.match(/^An affected (\S+) changed after the merge/);
    if (field) {
        const change = CHANGE_PHRASES[field[1]] ?? uiText(`${formatFieldName(field[1])} changed`, `${formatFieldName(field[1])} 已更改`);
        return uiText(`${change} after the merge, and undo would overwrite that change.`, `${change}在合并后有改动，撤销会覆盖该改动。`);
    }
    // The service reuses the exclusion message written for the model; the card
    // needs its own wording.
    if (code === 'library_excluded' || /is excluded from Beaver/i.test(text))
        return uiText('This library is excluded from Beaver. Re-enable it in Beaver Preferences, then retry.', "Beaver 已排除此文献库，请在设置中重新启用后再试。");
    if (code === 'stale_snapshot' || code === 'snapshot_required' || /changed since this merge was proposed/i.test(text)) {
        const changed = staleLabels.length ? ` (${staleLabels.join(', ')})` : '';
        return uiText(`The records changed after this merge was proposed${changed}. Refresh to review them again before applying.`, `提出合并建议后，记录已发生更改${changed}。请刷新并重新审核。`);
    }
    if (code === 'db_busy' || /Zotero is busy saving another change/i.test(text))
        return uiText('Zotero was busy saving another change, so nothing was changed. Try again in a moment.', "Zotero 正在保存其他更改，本次未做修改，请稍后重试。");
    if (code === 'item_unavailable' || /is unavailable or trashed/i.test(text))
        return uiText('A record in this merge is in the Trash or no longer exists.', "参与合并的一条记录已在回收站中或已不存在。");
    if (/permanently deleted/i.test(text))
        return uiText('An item from this merge was permanently deleted, so the merge cannot be undone.', "参与合并的条目已被永久删除，无法撤销合并。");
    return /[.!?]$/.test(text) ? text : `${text}.`;
}

/**
 * One line explaining why the merge or its undo did not go through, or null
 * when the action has no error to report.
 */
export function mergeErrorLine(action: AgentAction | undefined): string | null {
    if (!action || action.status !== 'error' || !action.error_message) return null;
    // The backend's own wording already says what is known and what to check.
    if (isUnconfirmedAction(action)) return action.error_message;
    // A retained result proves the merge landed, not which operation failed: a
    // merge whose acknowledgement failed looks the same as a failed undo. Only
    // errors raised by the undo itself are reported as one.
    const lead = !errorKeepsChange(action)
        ? uiText('Not merged', "未合并")
        : isUndoError(action)
          ? uiText('Undo not applied', "撤销未生效")
          : uiText('Merged, but an error occurred', "已合并，但出现错误");
    return `${lead}. ${mergeErrorReason(action.error_message, errorCode(action), staleChangeLabels(action))}`;
}
