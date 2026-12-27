import React from 'react';
import { DocLink } from './components/SettingsElements';
import { uiText } from '../../../src/utils/uiText';

export const API_KEY_PRICING = uiText(
    'With your own API key, each question uses 0.25 Beaver credits when Plus Tools are on and no Beaver credits when they’re off.',
    '使用你自己的 API 密钥时，开启 Plus Tools 后每个问题消耗 0.25 点数，关闭时不消耗点数。',
);

export const CreditPricing: React.FC = () => (
    <div className="font-color-secondary text-base mb-2 ml-1">
        {uiText('Each question costs 1 credit with the Beaver model.', '使用 Beaver 模型时，每个问题消耗 1 点数。')} {API_KEY_PRICING}
        <details className="mt-1">
            <summary className="text-link cursor-pointer">{uiText('When do I use more credits?', '什么时候会消耗更多点数？')}</summary>
            <div className="display-flex flex-col gap-2 mt-2">
                <div>
                    <strong>{uiText('Files.', '文件。')}</strong>{' '}
                    {uiText('Reading files costs nothing extra. Extracting information and finding passages to highlight share an allowance of 5 files per question. Each file counts once, only if processed successfully. Each additional group of up to 5 files costs 1 credit.',
                        '读取文件不额外消耗点数。提取信息和查找要突出的段落共用每个问题 5 个文件的额度。每个文件仅计一次，且仅在处理成功时计入。每增加一组（最多 5 个文件）消耗 1 点数。')}
                </div>
                <div>
                    <strong>{uiText('Batch jobs.', '批量任务。')}</strong>{' '}
                    {uiText('Before you approve a batch, Beaver shows the maximum total. It includes the question, this batch and any earlier batches you approved for the same question. The final charge can be lower.',
                        '批准批量任务前，Beaver 会显示最高总消耗，包括该问题、本批次以及你为同一问题批准的此前批次。最终消耗可能更低。')}
                </div>
                <div>
                    <strong>{uiText('Table fills.', '填充表格。')}</strong>{' '}
                    {uiText('Filling a table is separate from chat. Each item costs 0.2 credits for the full document or 0.05 credits for the title and abstract only. Failed items are free.',
                        '填充表格与对话分开计费。每个条目按全文计入为 0.2 点数，仅按标题和摘要计入为 0.05 点数。失败的条目不收费。')}
                    {' '}<DocLink path="credits">{uiText('Learn more', '了解更多')}</DocLink>
                </div>
            </div>
        </details>
    </div>
);
