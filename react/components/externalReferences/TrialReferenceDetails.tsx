import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { trialDetails, type ExternalReference } from '@beaver/agent-core/types/externalReferences';
import {
    formatRegistryDate,
    registryText,
    trialDocumentLabel,
    trialHeadline,
} from '@beaver/agent-core/citations/externalRecordDisplay';
import { DetailsActions, DetailsFrame, DetailsSection, RecordFacts, RecordLink, RecordLinks } from './ExternalRecordParts';
import { TrialTags, trialSummaryLine } from './TrialReferenceListItem';

function formatSize(bytes: number | null | undefined): string | null {
    if (!bytes || bytes <= 0) return null;
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function interventionLabel(name: string, type: string | null | undefined): string {
    if (!type) return name;
    const kind = type.replace(/_/g, ' ').toLowerCase();
    return `${name} (${kind})`;
}

/**
 * Trial registration details: the same headline and tags as the row, the
 * registry facts, the brief summary, every condition and intervention, the
 * documents on file, and the registry's data date.
 */
const TrialReferenceDetails: React.FC<{ item: ExternalReference }> = ({ item }) => {
    const details = trialDetails(item)!;
    const headline = trialHeadline(item);
    const officialTitle = item.title && item.title !== headline ? item.title : null;
    const interventions = (details.interventions ?? []).filter((intervention) => intervention.name);
    const documents = details.documents ?? [];
    const summary = trialSummaryLine(item, details);

    return (
        <DetailsFrame
            header={(
                <>
                    <div className="text-lg font-bold font-color-primary leading-tight pr-8">
                        {headline}{details.acronym ? ` (${details.acronym})` : ''}
                    </div>
                    <TrialTags details={details} />
                    {summary && <div className="font-color-secondary text-sm">{summary}</div>}
                    <RecordLinks item={item} />
                </>
            )}
            footer={<DetailsActions item={item} />}
        >
            <DetailsSection title={uiText("Study", "研究")}>
                <RecordFacts facts={[
                    [uiText('Official title', "正式标题"), officialTitle],
                    [uiText('Sponsor', "主办方"), details.lead_sponsor],
                    [uiText('Why stopped', "中止原因"), details.why_stopped ? registryText(details.why_stopped) : null],
                    [uiText('Started', "开始时间"), formatRegistryDate(details.start_date)],
                    [uiText('Primary completion', "主要终点完成时间"), formatRegistryDate(details.primary_completion_date)],
                    [uiText('First posted', "首次发布"), formatRegistryDate(details.first_posted)],
                    [uiText('Last updated', "上次更新"), formatRegistryDate(details.last_update_posted)],
                ]} />
            </DetailsSection>
            {item.abstract && (
                <DetailsSection title={uiText("Brief summary", "简要概述")}>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{registryText(item.abstract.trim())}</div>
                </DetailsSection>
            )}
            {(details.conditions?.length ?? 0) > 0 && (
                <DetailsSection title={uiText("Conditions", "疾病")}>
                    <div className="display-flex flex-row flex-wrap gap-1">
                        {details.conditions!.map((condition, index) => (
                            <span key={`${condition}-${index}`} className="ext-chip">{condition}</span>
                        ))}
                    </div>
                </DetailsSection>
            )}
            {interventions.length > 0 && (
                <DetailsSection title={uiText("Interventions", "干预措施")}>
                    <div className="display-flex flex-row flex-wrap gap-1">
                        {interventions.map((intervention, index) => (
                            <span key={`${intervention.name}-${index}`} className="ext-chip">
                                {interventionLabel(intervention.name!, intervention.type)}
                            </span>
                        ))}
                    </div>
                </DetailsSection>
            )}
            {documents.length > 0 && (
                <DetailsSection title={uiText("Documents", "文档")}>
                    <div className="display-flex flex-col gap-1 text-sm">
                        {documents.map((document, index) => {
                            const label = trialDocumentLabel(document);
                            const meta = [formatRegistryDate(document.date), formatSize(document.size)].filter(Boolean).join(' · ');
                            return (
                                <div key={`${document.url ?? label}-${index}`}>
                                    {document.url ? <RecordLink url={document.url}>{label}</RecordLink> : label}
                                    {meta && <span className="font-color-secondary"> · {meta}</span>}
                                </div>
                            );
                        })}
                    </div>
                </DetailsSection>
            )}
            {details.data_as_of && (
                <div className="text-sm font-color-secondary">
                    {uiText("Data as of", "数据截至")} {formatRegistryDate(details.data_as_of)} {uiText("· Source: ClinicalTrials.gov", "· 来源：ClinicalTrials.gov")}
                </div>
            )}
        </DetailsFrame>
    );
};

export default TrialReferenceDetails;
