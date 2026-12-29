import { uiText } from '../../src/utils/uiText';
/**
 * Which target a staged action runs on when its message is sent.
 *
 * Picking an action attaches what it runs on, but the user can change the
 * attachments before sending, so the target is picked again at send.
 */

import { ITEM_TARGET_TYPES, type ActionTargetType } from '@beaver/agent-core/types/actions';

/**
 * The target an action runs on at send, picked again from what the message
 * carries: the target it was bound to while that is still attached, else the
 * first it accepts that is (a collection, then items), else a topic. An
 * action bound to a topic moves to what was attached since, and a bound
 * target the action no longer accepts (it was edited) is picked again. Null
 * when it accepts none of what is attached and needs something.
 *
 * An unset bound target means the action runs on the attached items. Any
 * attached item counts for an action on files, notes or tables: whether it
 * has one was checked when the action was picked.
 */
export function sendTargetType(
    bound: ActionTargetType | undefined,
    accepts: readonly ActionTargetType[],
    attached: { collection: boolean; items: boolean },
): ActionTargetType | undefined | null {
    const itemTarget = ITEM_TARGET_TYPES.find(target => accepts.includes(target));
    // Unset: the attached items, for an action that takes items at all.
    const stillAttached = bound === undefined
        ? attached.items && itemTarget !== undefined
        : bound !== 'global' && accepts.includes(bound)
            && (bound === 'collection' ? attached.collection : attached.items);
    if (stillAttached) return bound;
    if (attached.collection && accepts.includes('collection')) return 'collection';
    if (attached.items && itemTarget) return itemTarget;
    if (accepts.includes('global')) return 'global';
    return null;
}

/** What an action can run on, for the message that says none is attached. */
export function neededTargetsText(accepts: readonly ActionTargetType[]): string {
    const names = [
        accepts.includes('collection') ? uiText('a collection', '一个分类') : null,
        accepts.includes('items') ? uiText('items', '条目') : accepts.includes('attachment') ? uiText('a file', '一个文件') : null,
        accepts.includes('note') ? uiText('a note', '一条笔记') : null,
        accepts.includes('table') ? uiText('a table', '一张表格') : null,
    ].filter((name): name is string => name !== null);
    return names.length > 0 ? names.join(uiText(' or ', '或')) : uiText('something', '操作对象');
}
