import { uiText } from '../../src/utils/uiText';
import { ZOTERO_ICONS } from '../components/icons/ZoteroIcon';

export const ANNOTATION_TEXT_BY_TYPE: Record<string, string> = {
    highlight: uiText('Highlight', '高亮'),
    underline: uiText('Underline', '下划线'),
    note: uiText('Sticky Note', '便签'),
    image: uiText('Area', '区域'),
};

export const ANNOTATION_PREVIEW_TEXT_BY_TYPE: Record<string, string> = {
    highlight: uiText('Highlighted Text', '高亮文字'),
    underline: uiText('Underlined Text', '带下划线的文字'),
    note: uiText('Sticky Note', '便签'),
    image: uiText('Selected Area', '所选区域'),
};

export const ANNOTATION_ICON_BY_TYPE: Record<string, string> = {
    highlight: ZOTERO_ICONS.ANNOTATE_HIGHLIGHT,
    underline: ZOTERO_ICONS.ANNOTATE_UNDERLINE,
    note: ZOTERO_ICONS.ANNOTATION,
    text: ZOTERO_ICONS.ANNOTATE_TEXT,
    image: ZOTERO_ICONS.ANNOTATE_AREA,
};
