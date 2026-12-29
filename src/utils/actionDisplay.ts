import type { Action } from '@beaver/agent-core/types/actions';
import { ALL_BUILTIN_ACTIONS } from '../../react/types/builtinActions';
import { uiText } from './uiText';

// Translate only unchanged built-ins, never prompts, exported data or user edits.
const builtinCopy = new Map<string, [string, string?, string?]>([
    ['builtin-summarize', ['总结文献', '为每个条目撰写 Zotero 摘要笔记，方便快速回顾。', '关注重点，例如研究方法']],
    ['builtin-tag-items', ['自动加标签', '优先使用已有标签，为选中条目添加统一的 Zotero 标签。']],
    ['builtin-fix-metadata-recent', ['补全元数据', '对照外部来源，补全所选条目或整个分类中缺失的摘要、DOI 等信息。', '要补全的字段，例如 DOI']],
    ['builtin-skim-paper', ['高亮速读', '高亮关键段落，帮助你在几分钟内掌握论文要点。', '重点关注什么']],
    ['builtin-color-code', ['分色批注', '用不同颜色标出研究问题、方法、结果和局限性。', '指定配色或关注重点']],
    ['builtin-collection-literature-review', ['撰写文献综述', '根据选中文献、分类或主题撰写带引文的主题综述，保存为 Zotero 笔记。', '主题、目的和篇幅']],
    ['builtin-find-similar', ['查找相关文献', '从文献库外查找与所选论文相关的研究，包括引用这些论文的文献。', '相关条件，例如采用相同方法']],
    ['builtin-find-papers', ['查找论文', '从文献库外搜索某一主题的论文，或找出分类、表格中遗漏的文献。', '主题或研究问题']],
    ['builtin-start-project', ['为新项目查找资料', '创建 Zotero 分类，从文献库和外部检索结果中添加文献。', '主题或研究问题']],
    ['builtin-research-table', ['用表格比较论文', '在研究表格中，针对选中条目、分类或主题下的每篇论文回答同一组问题。', '研究主题或比较维度']],
    ['builtin-tidy-up', ['整理文献库', '检查未分类条目、标签、重复项或元数据并进行整理。', '整理重点，例如标签或分类']],
    ['builtin-key-findings', ['高亮主要发现']],
    ['builtin-attachment-fit-research', ['与文献库中的研究比较']],
    ['builtin-note-check-citations', ['核对并补充引用']],
    ['builtin-review-note', ['审阅笔记并提出建议', undefined, '可选：需要哪方面的建议']],
    ['builtin-edit-note', ['优化笔记表述和结构', undefined, '可选：精简、调整结构或改善衔接']],
    ['builtin-collection-summarize', ['总结此分类']],
    ['builtin-collection-tag-all', ['为分类中的全部条目加标签']],
    ['builtin-organize-recent', ['整理最近添加的条目']],
    ['builtin-tag-untagged', ['为所有未标记条目加标签']],
    ['builtin-whats-new', ['发现新研究', '查找尚未加入文献库的近期重要论文或高影响力论文。', '主题或研究问题']],
    ['builtin-collection-gaps', ['查找分类缺失的文献', '分析此分类，推荐可补充关键缺口的论文。', '可选：要查找哪类缺口']],
    ['builtin-annotate', ['添加批注（旧版）', '在一份文档或整个文献库中高亮指定内容。', '要高亮的内容']],
    ['builtin-fit-research', ['与文献库中的研究比较', '将本文与库中其他研究对照，分析它支持、质疑或拓展的观点。', '比较维度，例如研究方法']],
    ['builtin-extract-references', ['查找重要参考文献', '找出本文的关键参考文献，检查是否已在文献库中。']],
    ['builtin-sort-into-collections', ['归入分类', '将选中的条目归入合适的分类。']],
    ['builtin-collection-organize-sub-collections', ['按主题整理为子分类', '为此分类中的条目推荐并创建主题子分类。', '按主题、方法或时期']],
    ['builtin-create-note', ['创建 Zotero 笔记', '围绕指定主题综合文献库中的资料，撰写带引文的笔记。', '笔记主题']],
    ['builtin-quick', ['快速回答', '直接回答简短问题，不使用工具或搜索文献库。', '输入简短问题']],
]);

export function actionDisplay(action: Action): Action {
    const copy = builtinCopy.get(action.id);
    const original = copy && ALL_BUILTIN_ACTIONS.find(entry => entry.id === action.id);
    if (!original || !copy || original.title !== action.title || original.description !== action.description
        || original.text !== action.text || original.shortTitle !== action.shortTitle) return action;
    return {
        ...action,
        title: uiText(action.title, copy[0]),
        shortTitle: action.shortTitle && uiText(action.shortTitle, copy[0]),
        description: action.description && copy[1] ? uiText(action.description, copy[1]) : action.description,
        argumentHint: action.argumentHint && copy[2] && action.argumentHint === original.argumentHint
            ? uiText(action.argumentHint, copy[2]) : action.argumentHint,
    };
}
