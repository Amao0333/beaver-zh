import type { ActionTargetType, AppliesToFilter } from '@beaver/agent-core/types/actions';
import { appliesToFromTargets } from '@beaver/agent-core/types/actions';
import { uiText } from '../../src/utils/uiText';

/** Category labels for the known action categories, with a Chinese label. */
const CATEGORY_TEXT: Record<string, [string, string] | undefined> = {
    research: ['Research', '研究'],
    write: ['Write', '写作'],
    organize: ['Organize', '整理'],
    annotate: ['Annotate', '批注'],
};

/** Display label for an action category; unknown ids and empty values pass through. */
export const actionCategoryText = (category: string | undefined): string => {
    if (!category) return uiText('Uncategorized', '未分类');
    const text = CATEGORY_TEXT[category];
    if (text) return uiText(text[0], text[1]);
    return category
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
};

const APPLIES_TO_LABELS: Record<AppliesToFilter, string> = {
    items: uiText('Items', '条目'),
    note: uiText('Notes', '笔记'),
    table: uiText('Tables', '表格'),
    collection: uiText('Collections', '分类'),
    global: uiText('General', '常规'),
};

/** Display label for an "Applies to" filter value. */
export const appliesToFilterText = (filter: AppliesToFilter): string => APPLIES_TO_LABELS[filter];

/** Short display label for an action's targets, e.g. "条目 · 分类". */
export const appliesToTargetsText = (targets: readonly ActionTargetType[], multipleItems = false): string => {
    const choice = appliesToFromTargets(targets);
    const parts: string[] = [];
    if (choice.items) parts.push(choice.needsFile ? uiText('Item files', '条目文件') : uiText('Items', '条目'));
    if (choice.notes) parts.push(uiText('Notes', '笔记'));
    if (choice.tables) parts.push(uiText('Tables', '表格'));
    if (choice.collections) parts.push(uiText('Collections', '分类'));
    if (choice.general || parts.length === 0) parts.push(uiText('General', '常规'));
    const label = parts.join(' · ');
    return multipleItems && choice.items ? `${label} (2+)` : label;
};

export { actionDisplay } from '../../src/utils/actionDisplay';
