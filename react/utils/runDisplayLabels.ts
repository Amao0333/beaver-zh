import { uiLocale } from '../../src/utils/uiText';

const activities = new Map([
    ['Create Table', '创建表格'],
    ['Read table', '读取表格'],
    ['Edit Table', '编辑表格'],
    ['Fill Table', '填写表格'],
    ['Item search', '检索条目'],
    ['Fulltext search', '检索全文'],
    ['Keyword search', '关键词检索'],
    ['List items', '列出条目'],
    ['List collections', '列出分类'],
    ['List tags', '列出标签'],
    ['List libraries', '列出文献库'],
    ['Zotero search', '检索 Zotero'],
    ['Get metadata', '读取元数据'],
    ['Edit metadata', '编辑元数据'],
    ['Get annotations', '读取批注'],
    ['Find annotations', '查找批注'],
    ['Edit annotations', '编辑批注'],
    ['Delete annotations', '删除批注'],
    ['Reading note', '阅读笔记'],
    ['Edit note', '编辑笔记'],
    ['Create note', '创建笔记'],
    ['Organize items', '整理条目'],
    ['Tag items', '为条目添加标签'],
    ['File items', '将条目归入分类'],
    ['Create collection', '创建分类'],
    ['Find duplicates', '查找重复条目'],
    ['Merge duplicates', '合并重复条目'],
    ['Manage tags', '管理标签'],
    ['Manage collections', '管理分类'],
    ['Reading', '阅读'],
    ['Search in documents', '在文档中检索'],
    ['Search in attachment', '在附件中检索'],
    ['Search in attachments', '在附件中检索'],
    ['Find in attachments', '在附件中查找'],
    ['Retrieving data', '读取数据'],
    ['Reading documentation', '阅读帮助文档'],
    ['Loading tool results', '加载工具结果'],
    ['Viewing pages', '查看页面'],
    ['Viewing', '查看'],
    ['Extracting', '提取信息'],
    ['Highlight annotations', '高亮批注'],
    ['Note annotations', '笔记批注'],
    ['Creating highlight annotations', '添加高亮批注'],
    ['Creating underline annotations', '添加下划线批注'],
    ['Creating sticky notes', '添加便签'],
    ['Finding passages', '定位原文段落'],
    ['Suggestions', '建议'],
    ['Asking a question', '提问'],
    ['Web search', '网页检索'],
    ['Add item', '添加条目'],
    ['Import items', '导入条目'],
    ['Lookup work', '查找文献'],
    ['Related works', '相关文献'],
    ['Book chapters', '书籍章节'],
    ['PubMed search', '检索 PubMed'],
    ['Literature search', '检索文献'],
    ['Name lookup', '检索名称'],
    ['ClinicalTrials.gov search', '检索 ClinicalTrials.gov'],
    ['ClinicalTrials.gov record', 'ClinicalTrials.gov 记录'],
    ['Batch job', '批量任务'],
    ['Working through items', '逐项处理'],
    ['Recording findings', '记录发现'],
    ['Examine batch results', '查看批量处理结果'],
    ['Loading tools', '加载工具'],
    ['Finding tools', '查找工具'],
    ['Calling function', '调用函数'],
    ['Checked similar tags', '已检查相似标签'],
    ['Retrieving previous results', '读取之前的结果'],
    ['Loading skill', '加载技能'],
    ['Finding references', '查找参考文献'],
    ['Finding citing works', '查找引证文献'],
    ['Citations', '引证文献'],
    ['References', '参考文献'],
    ['Author lookup', '查找作者'],
    ['Journal lookup', '查找期刊'],
    ['List tags in collection', '列出分类中的标签'],
]);

const errors = new Map([
    ['Account Error', '账号异常'],
    ['Subscription Required', '需要订阅'],
    ['Model Not Available', '模型不可用'],
    ['Model Not Supported', '不支持此模型'],
    ['API Key Required', '需要 API 密钥'],
    ['Limit Reached', '已达用量上限'],
    ['Rate Limit Exceeded', '请求过于频繁'],
    ['API Key Issue', 'API 密钥异常'],
    ['AI Service Problem', 'AI 服务异常'],
    ['Context Limit Reached', '已达上下文长度上限'],
    ['Content Blocked', '内容已被拦截'],
    ['Request Problem', '请求异常'],
    ['Connection Failed', '连接失败'],
    ['Update Required', '需要更新'],
    ['System Error', '系统错误'],
    ['Server Error', '服务器错误'],
    ['Client Error', '客户端错误'],
    ['An error occurred', '发生错误'],
]);

export function runErrorTitle(title: string): string {
    return uiLocale === 'zh-CN' ? errors.get(title) ?? title : title;
}

// Only the heading belongs to the client. Everything after it may be a title, query or progress message.
export function runActivityTitle(label: string, noChange = false): string {
    if (uiLocale !== 'zh-CN') return label;
    const index = label.indexOf(': ');
    const heading = activities.get(index < 0 ? label : label.slice(0, index));
    if (!heading) {
        return label.replace(/^References in /, '参考文献: ').replace(/^Citations to /, '引证文献: ')
            .replace(/^List collections in /, '列出分类: ').replace(/^List tags in /, '列出标签: ');
    }
    if (index < 0) return heading;
    const detail = label.slice(index + 2);
    if (noChange && detail === 'no change needed') return heading + ': 无需更改';
    if (noChange && detail === 'nothing found to change') return heading + ': 未找到可修改的内容';
    return heading + label.slice(index);
}

const units = new Map([
    ['result', '条结果'], ['document', '份文档'], ['collection', '个分类'], ['tag', '个标签'],
    ['match', '处匹配'], ['annotation', '条批注'], ['chapter', '章'], ['candidate', '个候选项'], ['group', '组'],
]);
const statuses = new Map([
    ['(no documents read)', '（未读取任何文档）'], ['(not found)', '（未找到）'],
    ['(skipped)', '（已跳过）'], ['(no response)', '（未回复）'], ['(answered)', '（已回答）'],
]);

export function runActivitySuffix(suffix: string): string {
    if (uiLocale !== 'zh-CN') return suffix;
    const count = /^\((\d+) ([a-z]+)\)$/.exec(suffix);
    if (count) {
        const unit = units.get(count[2] === 'matches' ? 'match' : count[2].replace(/s$/, ''));
        if (unit) return `（${count[1]} ${unit}）`;
    }
    return statuses.get(suffix) ?? suffix
        .replace(/^\((\d+) found\)$/, '（找到 $1 条）')
        .replace(/^\((\d+) of (\d+) found\)$/, '（找到 $1 条，共 $2 条）')
        .replace(/^\((\d+) of (\d+)\)$/, '（显示 $1 条，共 $2 条）')
        .replace(/^\(groups (\d+–\d+) of (\d+)\)$/, '（第 $1 组，共 $2 组）');
}
