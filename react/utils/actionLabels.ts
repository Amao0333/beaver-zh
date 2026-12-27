import type { Action, ActionTargetType, AppliesToFilter } from '@beaver/agent-core/types/actions';
import { appliesToFromTargets } from '@beaver/agent-core/types/actions';
import { BUILTIN_ACTIONS } from '../types/builtinActions';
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

// Translate only unchanged built-ins, never prompts, exported data or user edits.
const builtinCopy = new Map<string, [string, string]>([
    ['builtin-summarize', ['总结文献', '为每个条目撰写 Zotero 摘要笔记，方便快速回顾。']],
    ['builtin-tag-items', ['自动加标签', '优先使用已有标签，为选中条目添加统一的 Zotero 标签。']],
    ['builtin-fix-metadata-recent', ['补全元数据', '对照外部来源，补全所选条目或整个分类中缺失的摘要、DOI 等信息。']],
    ['builtin-skim-paper', ['高亮速读', '高亮关键段落，帮助你在几分钟内掌握论文要点。']],
    ['builtin-color-code', ['分色批注', '用不同颜色标出研究问题、方法、结果和局限性。']],
    ['builtin-collection-literature-review', ['撰写文献综述', '根据选中文献、分类或主题撰写带引文的主题综述，保存为 Zotero 笔记。']],
    ['builtin-find-similar', ['查找相关文献', '从文献库外查找与所选论文相关的研究，包括引用这些论文的文献。']],
    ['builtin-find-papers', ['查找论文', '从文献库外搜索某一主题的论文，或找出分类、表格中遗漏的文献。']],
    ['builtin-start-project', ['为新项目查找资料', '创建 Zotero 分类，从文献库和外部检索结果中添加文献。']],
    ['builtin-research-table', ['用表格比较论文', '在研究表格中，针对选中条目、分类或主题下的每篇论文回答同一组问题。']],
    ['builtin-tidy-up', ['整理文献库', '检查未分类条目、标签、重复项或元数据并进行整理。']],
]);

export function actionDisplay(action: Action) {
    const copy = builtinCopy.get(action.id);
    const original = copy && BUILTIN_ACTIONS.find(entry => entry.id === action.id);
    if (!original || !copy || original.title !== action.title || original.description !== action.description
        || original.text !== action.text || original.shortTitle !== action.shortTitle) return action;
    return {
        title: uiText(action.title, copy[0]),
        shortTitle: action.shortTitle && uiText(action.shortTitle, copy[0]),
        description: uiText(action.description ?? "", copy[1]),
    };
}
