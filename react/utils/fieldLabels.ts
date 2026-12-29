import { uiText } from '../../src/utils/uiText';
/** Display labels for Zotero item fields whose camelCase name reads poorly. */
const FIELD_LABELS: Record<string, string> = {
    abstractNote: uiText('Abstract', "摘要"),
    accessDate: uiText('Accessed', "访问日期"),
    publicationTitle: uiText('Publication', "出版物"),
    DOI: 'DOI',
    ISBN: 'ISBN',
    ISSN: 'ISSN',
    url: 'URL',
    shortTitle: uiText('Short Title', "短标题"),
    seriesNumber: uiText('Series Number', "系列编号"),
    seriesTitle: uiText('Series Title', "系列标题"),
    archiveLocation: uiText('Archive Location', "档案位置"),
    callNumber: uiText('Call Number', "索书号"),
};

/** Format a field name for display (camelCase -> Title Case). */
export function formatFieldName(field: string): string {
    if (FIELD_LABELS[field]) {
        return FIELD_LABELS[field];
    }
    return field
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (str) => str.toUpperCase())
        .trim();
}
