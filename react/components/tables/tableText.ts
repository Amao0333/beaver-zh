import { uiLocale } from '../../../src/utils/uiText';
import { newItemCount, type TableUpdates } from '@beaver/agent-core/layouts/tableUpdates';
import { updatesText, updatesTitle } from '@beaver/agent-core/run-state/tableFillCopy';

export function tableUpdateNotice(updates: TableUpdates, fills: boolean) {
    if (uiLocale !== 'zh-CN') return { text: updatesText(updates, { sourceName: true }), title: updatesTitle(updates, { fills }) };
    const count = newItemCount(updates);
    const documents = updates.new_documents.length;
    const only = !documents && updates.new_items.length === 1 && updates.new_items[0].name;
    const text = [
        count && (only ? `“${only}”新增 ${count} 个条目` : `${count} 个新条目`),
        documents && `${documents} 份新文档`,
    ].filter(Boolean).join(' · ');
    const sources = updates.new_items.map(source => `“${source.name || '来源'}”新增 ${source.ids.length} 个条目。`);
    if (documents) sources.push(`${documents} 个先前没有原文的条目已有文档。`);
    sources.push(fills || !count ? '点击更新可在填充前查看费用。' : '点击更新将新条目加入表格。');
    return { text, title: sources.join('') };
}

// Translate display copy from the shared table engine only. Column names, cell values
// and server messages go straight to their original renderers.
const labels = new Map([
    ['Fill', '填充'],
    ['Create table', '创建表格'],
    ['Fill table', '填充表格'],
    ['Fill the table now', '立即填充表格'],
    ['Screen and fill now', '立即初筛并填充'],
    ['Screen the sources now', '立即初筛来源'],
    ['No criteria', '无初筛条件'],
    ['No questions', '无问题'],
    ['Document found', '已找到文档'],
    ['Documents found', '已找到文档'],
    ['New items', '新条目'],
    ['New column', '新列'],
    ['New columns', '新列'],
    ['Empty cells', '空白单元格'],
    ['Changed', '已更改'],
    ['Retry', '重试'],
    ['Full text', '全文'],
    ['Title and abstract only', '仅标题和摘要'],
    ['Skipped', '已跳过'],
    ['free', '免费'],
    ['Get credits', '获取点数'],
    ['Add credits', '补充点数'],
    ['Less than a minute left', '剩余时间不足一分钟'],
    ['Stopping…', '正在停止…'],
    ['Add a title.', '请填写表格标题。'],
    ['Add a source.', '请添加来源。'],
    ['Counting items…', '正在统计条目…'],
    ['Remove the source that cannot be used.', '请移除不可用的来源。'],
    ['The sources contain no items.', '来源中没有条目。'],
    ['My Library cannot hold the table (excluded or read-only). Keep the sources in one library Beaver can write to.', '“我的文库”已被排除或为只读，无法保存表格。请将来源集中在一个 Beaver 可写入的文库中。'],
    ['A column needs a name.', '请填写列名。'],
    ['Add a name.', '请填写名称。'],
    ['Add the question this column asks.', '请填写此列的问题。'],
    ['Add at least one option.', '请至少添加一个选项。'],
    ['Options must differ.', '选项不能重复。'],
    ['Add a label to each defined option.', '请为每个有定义的选项填写名称。'],
    ['You can still add rows and edit cells by hand.', '仍可手动添加行和编辑单元格。'],
    ['Filling uses Beaver credits, and you have none. You can still add rows and edit cells by hand.', '填充需要 Beaver 点数，你的点数已用完。仍可手动添加行和编辑单元格。'],
]);

export function tableText(text: string): string {
    if (uiLocale !== 'zh-CN') return text;
    const label = labels.get(text);
    if (label) return label;
    // A validation issue can be prefixed with a user-defined column title.
    const split = text.lastIndexOf(': ');
    if (split >= 0 && labels.has(text.slice(split + 2))) {
        return text.slice(0, split) + '：' + labels.get(text.slice(split + 2));
    }
    return text
        .replace(/^Use at most ([\d,]+) options, or a text column\.$/, '选项不能超过 $1 个，也可以改用文本列。')
        .replace(/^Keep each option to ([\d,]+) characters\.$/, '每个选项最多 $1 个字符。')
        .replace(/^Keep each definition to ([\d,]+) characters\.$/, '每条定义最多 $1 个字符。')
        .replace(/^Keep the definitions to ([\d,]+) characters together\.$/, '所有定义合计最多 $1 个字符。')
        .replace(/^A table holds at most ([\d,]+) question columns\.$/, '每张表格最多可设置 $1 个问题列。')
        .replace(/^([\d,]+) columns are incomplete\.$/, '有 $1 列尚未填写完整。')
        .replace(/^This table would have ([\d,]+) items?; the maximum is ([\d,]+)\. Remove sources to continue\.$/, '表格将有 $1 个条目，超过 $2 个条目的上限。请先移除部分来源。')
        .replace(/^([\d,]+) items? × ([\d,]+) questions? would be ([\d,]+) answers; a table holds at most ([\d,]+)\. Remove sources or questions to continue\.$/, '$1 个条目 × $2 个问题将生成 $3 个回答，超过 $4 个回答的上限。请先移除部分来源或问题。')
        .replace(/^([\d,]+) items? from ([\d,]+) sources?$/, '$2 个来源，共 $1 个条目')
        .replace(/^([\d,]+) (?:criterion|criteria)$/, '$1 条初筛条件')
        .replace(/^([\d,]+) questions?$/, '$1 个问题')
        .replace(/^([\d,]+) items? across sources/, '多个来源共 $1 个条目')
        .replace(/; found in more than one source, merged −([\d,]+)$/, '，已合并 $1 个重复条目')
        .replace(/; duplicates are merged on create$/, '，创建时会合并重复条目')
        .replace(/^Fill ([\d,]+) of ([\d,]+)$/, '填充 $1 / $2')
        .replace(/^Fill ([\d,]+) rows?$/, '填充 $1 行')
        .replace(/^Fill ([\d,]+) columns?$/, '填充 $1 列')
        .replace(/^Fill ([\d,]+) items?$/, '填充 $1 个条目')
        .replace(/^Fill ([\d,]+)$/, '填充 $1')
        .replace(/^Stop · /, '停止 · ')
        .replace(/^Stopping… finishing ([\d,]+) items?$/, '正在停止…等待 $1 个条目处理完毕')
        .replace(/^About ([\d,]+) minutes? left$/, '还需约 $1 分钟')
        .replace(/Filled ([\d,]+) of ([\d,]+) items?/, '已填充 $1 / $2 个条目')
        .replace(/Filled ([\d,]+) items?/, '已填充 $1 个条目')
        .replace(/([\d,]+) couldn't be read/g, '$1 个条目无法读取')
        .replace(/([\d,]+) items? could not be saved/, '$1 个条目无法保存')
        .replace(/([\d,]+) answers? left for the next fill/, '$1 个回答留待下次填充')
        .replace('Prices changed; fill again to see the new cost', '价格已变化，请再次点击填充以查看最新费用')
        .replace('The fill stopped because the account changed', '账号已更改，填充已停止')
        .replace('The fill stopped: Beaver could not reach its server', '无法连接 Beaver 服务器，填充已停止')
        .replace('The fill stopped when Beaver closed,', 'Beaver 已关闭，填充已停止')
        .replace('The fill stopped', '填充已停止')
        .replace('because a library was excluded from Beaver', '，因为文库已从 Beaver 中排除')
        .replace('because the library became read-only', '，因为文库已变为只读')
        .replace('because the table is no longer available', '，因为表格已不可用')
        .replace('Out of credits', '点数已用完')
        .replace('the rest stay pending', '其余条目等待填充')
        .replace(/^Stopped after ([\d,]+) of ([\d,]+) items?/, '已停止，已处理 $1 / $2 个条目')
        .replace(/ after ([\d,]+) of ([\d,]+) items?/, '，已处理 $1 / $2 个条目')
        .replace(/([\d,]+) from (PDF|EPUB)/g, '$1 个来自 $2')
        .replace(/([\d,]+) from web snapshot/g, '$1 个来自网页快照')
        .replace(/([\d,]+) from full text/g, '$1 个来自全文')
        .replace(/([\d,]+) from title and abstract/g, '$1 个来自标题和摘要')
        .replace(/([\d,]+) can't be read/g, '$1 个无法读取')
        .replace(/^([\d,]+) items? (?:has|have) no full text: ([\d,]+) (?:is|are) read from (?:its|their) abstracts?, ([\d,]+) (?:is|are) skipped\.$/, '$1 个条目没有全文，$2 个使用摘要，跳过 $3 个。')
        .replace(/^([\d,]+) items? (?:has|have) no full text and (?:is|are) read from (?:its|their) abstracts?\.$/, '$1 个条目没有全文，将读取摘要。')
        .replace(/^([\d,]+) items? (?:has|have) no full text or abstract and (?:is|are) skipped\.$/, '$1 个条目没有全文或摘要，将跳过。')
        .replace(/^Retry ([\d,]+) items? that failed last time$/, '重试上次失败的 $1 个条目')
        .replace(/^Trial run on the first ([\d,]+) rows? with work to do$/, '先试填前 $1 个待处理行')
        .replace(/^Up to ([\d,]+) items?$/, '最多 $1 个条目')
        .replace(/^([\d,]+) items?$/, '$1 个条目')
        .replace(/^([\d,.]+) each$/, '每项 $1 点')
        .replace(/([\d,.]+) credits?\b/g, '$1 点')
        .replace(/Table fills are charged separately from chat\. Failed items are free\./g, '表格填充与对话分开计费，失败的条目不扣点。')
        .replace(/^Filling costs ([\d,.]+) 点 per full document or ([\d,.]+) 点 for title and abstract only\./, '阅读全文每项 $1 点，仅读取标题和摘要每项 $2 点。')
        .replace(/^Filling costs ([\d,.]+) 点 per item\./, '填充每项 $1 点。')
        .replace(/You have ([\d,.]+) 点\./, '你有 $1 点。')
        .replace(/Fills already running may use up to ([\d,.]+) of your ([\d,.]+) 点\./, '你有 $2 点，正在运行的填充任务最多占用 $1 点。')
        .replace(/^This fill needs ([\d,.]+) 点 and you have ([\d,.]+)\./, '本次填充需要 $1 点，你有 $2 点。')
        .replace(/^This fill needs ([\d,.]+) 点\./, '本次填充需要 $1 点。')
        .replace('It stops when your credits run out.', '点数耗尽后将停止填充。')
        .replace(/^Your ([\d,.]+) 点 (?:doesn't|don't) cover the first item this fill reads\./, '你有 $1 点，不足以填充第一个条目。')
        .replace(/^Your ([\d,.]+) 点 covers? (?:the first )?([\d,]+) of ([\d,]+) items?\./, '你有 $1 点，足以填充 $2 / $3 个条目。')
        .replace(/What's left covers (?:the first )?([\d,]+) of ([\d,]+) items?\./, '剩余点数可填充 $1 / $2 个条目。')
        .replace('The rest can be filled once you add credits.', '补充点数后可继续填充剩余条目。')
        .replace('Wait for them to finish or add credits.', '请等待任务结束或补充点数。')
        .replace(/^Each paper is read again, so filling one column costs as much as filling all of them\. Finish your column changes first/, '每篇文献都要重新阅读，因此填充一列与填充所有列费用相同。请先完成所有列的修改')
        .replace('请先完成所有列的修改.', '请先完成所有列的修改。')
        .replace(/, then try ([\d,]+) rows to check the answers\.$/, '，再试填 $1 行检查回答。')
        .replace(/^Filling this column reads up to ([\d,]+) items?( again)?, at most ([\d,.]+) 点\. Add your other columns first; one fill answers them all\.$/, (_, n, again, cost) =>
            '填充此列最多' + (again ? '重新' : '') + '读取 ' + n + ' 个条目，最多消耗 ' + cost + ' 点。建议先添加其他列，再一次性填充。');
}
