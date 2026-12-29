import { uiText } from '../../src/utils/uiText';
import type { ContentKind, OcrReason } from '@beaver/agent-core/extract/document/shared/contentKinds';
import type { ItemValidationState } from '../atoms/itemValidation';

/**
 * Shared, UI-facing copy for attachment readability across every surface that
 * shows it (the item-added toast, item chip popups, and source-button
 * tooltips). Keeping the wording in one place stops the surfaces from drifting.
 *
 * Three kinds of failure are distinguished, because they need different language:
 *  - File problem: this particular file is missing, not downloaded, damaged,
 *    too large or too long. The copy names that problem and never suggests that
 *    Beaver can't read the kind of file.
 *  - Content category: a supported kind Beaver can't read in this form or setup
 *    (scanned or password-protected PDF, image without a vision model). The copy
 *    names the category ("Beaver can't read scanned PDF attachments").
 *  - Unsupported type: a kind Beaver doesn't handle (snapshot, Word, video, …).
 *    The copy says the attachment kind isn't supported, grouped by kind.
 *
 * This module is pure and React-free so it can be reused by any client.
 */

/** Minimal facts needed to describe why an attachment isn't readable. */
export interface AttachmentReadabilityInfo {
    state: ItemValidationState['state'];
    statusCode?: string | null;
    contentKind?: ContentKind;
    pageCount?: number | null;
    /** Blocked for exceeding the page limit, whatever `statusCode` says. */
    pageLimitExceeded?: boolean;
    /** Why a scan (`pdf_needs_ocr`) has no text. */
    ocrReason?: OcrReason | null;
    /** The account's OCR page limit, for a scan's label. */
    ocrMaxPages?: number | null;
    /** True for the item's "best" attachment (usually the main PDF). */
    isPrimary: boolean;
}

/** Plural nouns for unsupported content kinds, used in "Beaver doesn't support …". */
const UNSUPPORTED_KIND_NOUNS: Partial<Record<ContentKind, string>> = {
    snapshot: uiText('web snapshots', "网页快照"),
    linked_url: uiText('web links', "网页链接"),
    word: uiText('Word documents', "Word 文档"),
    spreadsheet: uiText('spreadsheets', "电子表格"),
    presentation: uiText('presentations', "演示文稿"),
    audio: uiText('audio files', "音频文件"),
    video: uiText('videos', "视频"),
    archive: uiText('archives', "压缩包"),
};

/** Kind labels composed into "{Kind} attachments are not supported". */
const UNSUPPORTED_ATTACHMENT_KIND_LABELS: Partial<Record<ContentKind, string>> = {
    snapshot: uiText('Snapshot', "网页快照"),
    linked_url: uiText('Web link', "网页链接"),
    word: 'Word',
    spreadsheet: uiText('Spreadsheet', "电子表格"),
    presentation: uiText('Presentation', "演示文稿"),
    audio: uiText('Audio', "音频"),
    video: uiText('Video', "视频"),
    archive: uiText('Archive', "压缩包"),
};

/**
 * Status codes for a category of file Beaver can't read, rather than a problem
 * with one file, and the kind adjective naming that category.
 */
const CATEGORY_DESCRIPTORS: Readonly<Record<string, string>> = {
    pdf_needs_ocr: uiText('scanned PDF', "扫描版 PDF"),
    pdf_encrypted: uiText('password-protected PDF', "加密 PDF"),
};

/**
 * Second line for a scan OCR can't read but the model can view page by page.
 * Only an OCR-read scan supports sentence-level citations and highlights.
 */
export const SCAN_PAGES_ONLY_DETAIL = uiText("Beaver can view its pages, but can't cite or highlight its text.", "Beaver 可以查看页面，但无法引用或高亮其中的文字。");

/**
 * A scan's label when OCR gives no text for it. Blocked means the model can't
 * view its pages either; otherwise the label says why OCR doesn't read it.
 */
function scanIssueLabel(info: AttachmentReadabilityInfo): string {
    if (info.state === 'blocked') return uiText('Scan needs a model with vision', "扫描件需要支持图像的模型");
    switch (info.ocrReason) {
        case 'off':
            return uiText('Turn on OCR to read this scan', "启用 OCR 以读取此扫描件");
        case 'too_many_pages':
            return info.ocrMaxPages != null
                ? uiText(`Scan is too long for OCR (over ${info.ocrMaxPages} pages)`, `扫描件过长，超出 OCR 的 ${info.ocrMaxPages} 页上限`)
                : uiText('Scan is too long for OCR', "扫描件过长，无法使用 OCR");
        case 'not_available':
            return uiText("OCR isn't included in your plan", "当前套餐不含 OCR");
        case 'failed':
            return uiText("OCR couldn't read this scan", "OCR 未能识别此扫描件");
        default:
            return uiText('Scanned PDF without a text layer', "没有文本层的扫描版 PDF");
    }
}

/** True for a scan OCR can't read whose pages the model can still view. */
export function isPagesOnlyScan(info: AttachmentReadabilityInfo): boolean {
    return info.statusCode === 'pdf_needs_ocr' && info.state === 'unreadable' && !info.pageLimitExceeded;
}

/** The status line's second line for an attachment, if any. */
export function attachmentIssueDetail(info: AttachmentReadabilityInfo): string | undefined {
    return isPagesOnlyScan(info) ? SCAN_PAGES_ONLY_DETAIL : undefined;
}

/** Nouns for a supported kind's file, composed into "{File} isn't available". */
const FILE_NOUNS: Partial<Record<ContentKind, string>> = {
    pdf: uiText('PDF file', "PDF 文件"),
    epub: uiText('EPUB file', "EPUB 文件"),
    text: uiText('Text file', "文本文件"),
    image: uiText('Image file', "图片文件"),
};

/** Content kinds whose failure is intrinsic to the file type, not the instance. */
const TYPE_PROBLEM_KINDS: ReadonlySet<string> = new Set([
    'snapshot', 'linked_url', 'word', 'spreadsheet', 'presentation', 'audio', 'video', 'archive', 'other',
]);

/** Convert a Jotai validation state into the minimal readability facts. */
export function toReadabilityInfo(validation: ItemValidationState | undefined): AttachmentReadabilityInfo {
    if (!validation || validation.state === 'checking') {
        return { state: 'checking', isPrimary: false };
    }
    return {
        state: validation.state,
        statusCode: validation.statusCode,
        contentKind: validation.contentKind ?? validation.attachmentInfo?.content_kind,
        pageCount: validation.pageCount ?? validation.attachmentInfo?.page_count,
        pageLimitExceeded: validation.pageLimitExceeded,
        ocrReason: validation.attachmentInfo?.ocr_reason,
        ocrMaxPages: validation.ocrMaxPages,
        isPrimary: validation.attachmentInfo?.is_primary ?? false,
    };
}

function isTypeProblem(info: AttachmentReadabilityInfo): boolean {
    return !!info.contentKind && TYPE_PROBLEM_KINDS.has(info.contentKind);
}

/**
 * True when the issue belongs to this file (missing, damaged, too large or too
 * long), not to a kind of file Beaver can't read.
 */
function isFileProblem(info: AttachmentReadabilityInfo): boolean {
    if (info.pageLimitExceeded) return true;
    if (isTypeProblem(info)) return false;
    if (info.statusCode && CATEGORY_DESCRIPTORS[info.statusCode]) return false;
    // An image without a status code is blocked by the model, not the file.
    return !(info.contentKind === 'image' && !info.statusCode);
}

function fileNoun(info: AttachmentReadabilityInfo): string {
    return (info.contentKind && FILE_NOUNS[info.contentKind]) || uiText('File', "文件");
}

function joinOr(parts: string[]): string {
    if (parts.length <= 1) return parts[0] ?? '';
    if (parts.length === 2) return parts.join(uiText(' or ', '或'));
    return uiText(`${parts.slice(0, -1).join(', ')}, or ${parts[parts.length - 1]}`, parts.join('、'));
}

function joinAnd(parts: string[]): string {
    if (parts.length <= 1) return parts[0] ?? '';
    if (parts.length === 2) return uiText(`${parts[0]} and ${parts[1]}`, `${parts[0]} 和 ${parts[1]}`);
    return uiText(`${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`, `${parts.slice(0, -1).join(', ')} 和 ${parts[parts.length - 1]}`);
}

function unsupportedKindsLabel(kinds: ContentKind[]): string {
    const nouns = Array.from(new Set(kinds.map((k) => UNSUPPORTED_KIND_NOUNS[k] ?? uiText('these files', "这些文件"))));
    return uiText(`Beaver doesn't support ${joinOr(nouns)}`, `Beaver 不支持 ${joinOr(nouns)}`);
}

function unsupportedAttachmentsLabel(issues: AttachmentReadabilityInfo[]): string {
    const labels: string[] = [];
    for (const issue of issues) {
        const kind = issue.contentKind;
        if (!kind) return uiText('Some attachments are not supported', "不支持部分附件");
        const label = UNSUPPORTED_ATTACHMENT_KIND_LABELS[kind];
        if (!label) return uiText('Some attachments are not supported', "不支持部分附件");
        if (!labels.includes(label)) labels.push(label);
    }
    return uiText(`${joinAnd(labels)} attachments are not supported`, `不支持以下附件：${joinAnd(labels)}`);
}

/**
 * Summarize unsupported attachment kinds across a set of attachment results.
 */
export function summarizeUnsupportedAttachments(infos: AttachmentReadabilityInfo[]): string {
    const unsupportedIssues = infos.filter(
        (info) => (info.state === 'unreadable' || info.state === 'blocked') && isTypeProblem(info),
    );
    return unsupportedIssues.length > 0 ? unsupportedAttachmentsLabel(unsupportedIssues) : '';
}

/** Short, human reason a single attachment isn't readable. */
export function attachmentIssueLabel(info: AttachmentReadabilityInfo): string {
    // Checked first: a long scanned PDF keeps `pdf_needs_ocr` but is blocked for length.
    if (info.pageLimitExceeded) {
        const kind = info.contentKind === 'epub' ? 'EPUB' : 'PDF';
        return info.pageCount != null ? uiText(`${kind} is too long (${info.pageCount} pages)`, `${kind} 过长（${info.pageCount} 页）`) : uiText(`${kind} is too long`, `${kind} 过长`);
    }
    switch (info.statusCode) {
        case 'pdf_needs_ocr':
            return scanIssueLabel(info);
        case 'pdf_encrypted':
            return uiText('PDF is password-protected', "PDF 受密码保护");
        case 'pdf_invalid':
        case 'pdf_parser_crash':
        case 'pdf_unreadable':
        case 'pdf_analysis_error':
            return uiText("PDF couldn't be read", "无法读取 PDF");
        case 'file_too_large':
            return uiText(`${fileNoun(info)} is too large to read`, `${fileNoun(info)} 太大，无法读取`);
        case 'file_not_local':
        case 'file_not_on_server':
            return uiText(`${fileNoun(info)} isn't available`, `${fileNoun(info)} 不可用`);
        case 'file_not_local_remote':
        case 'file_sync_disabled':
        case 'group_file_sync_disabled':
            return uiText(`${fileNoun(info)} isn't downloaded`, `${fileNoun(info)} 尚未下载`);
        case 'linked_file_missing':
            return uiText('Linked file is missing', "链接文件丢失");
        case 'download_failed':
            return uiText(`${fileNoun(info)} couldn't be downloaded`, `无法下载 ${fileNoun(info)}`);
        case 'epub_no_text':
        case 'epub_invalid':
            return uiText("EPUB couldn't be read", "无法读取 EPUB");
    }

    const kind = info.contentKind;
    if (kind === 'image') {
        return uiText('Image needs a vision model', "需要支持图像的模型");
    }
    if (isTypeProblem(info)) {
        return unsupportedKindsLabel([kind!]);
    }
    const noun = kind && FILE_NOUNS[kind];
    return noun ? uiText(`${noun} couldn't be read`, `无法读取 ${noun}`) : uiText("Couldn't be read", "无法读取");
}

/** Kind adjective composed into "Beaver can't read {X} attachments". */
const KIND_DESCRIPTOR: Partial<Record<ContentKind, string>> = {
    pdf: 'PDF',
    epub: 'EPUB',
    text: uiText('text', '文本'),
    image: uiText('image', '图片'),
    snapshot: uiText('snapshot', '快照'),
    linked_url: uiText('web link', '网页链接'),
    word: 'Word',
    spreadsheet: uiText('spreadsheet', '电子表格'),
    presentation: uiText('presentation', '演示文稿'),
    audio: uiText('audio', '音频'),
    video: uiText('video', '视频'),
    archive: uiText('archive', '压缩包'),
};

/**
 * Kind adjective for the readability message ("scanned PDF", "snapshot", …).
 * The kind is qualified ("scanned PDF") only where that both narrows the problem
 * and reads naturally; otherwise it is the plain kind. Empty when unknown.
 */
function attachmentDescriptor(info: AttachmentReadabilityInfo): string {
    return (!info.pageLimitExceeded && info.statusCode && CATEGORY_DESCRIPTORS[info.statusCode])
        || (info.contentKind && KIND_DESCRIPTOR[info.contentKind])
        || '';
}

export interface RegularItemReadabilitySummary {
    /** True when at least one attachment is readable (the item is usable). */
    usable: boolean;
    readableCount: number;
    totalCount: number;
    /**
     * Attachment-scoped headline shown when at least one attachment can't be
     * read, e.g. "Snapshot attachments are not supported", "PDF file isn't
     * available" or "Some scanned PDF attachments can't be read". Empty when
     * every completed attachment is readable, there are no attachments, or
     * validation is still in progress.
     */
    label: string;
    /** Optional second line, e.g. that a scan's pages can still be viewed. */
    detail?: string;
}

/**
 * Summarize a regular item's attachment readability into a single headline.
 *
 * The headline is scoped to attachments, not the item: a regular item stays
 * usable (organize, tag, cite) even when some attachment content can't be read,
 * so this must not read as an item-level failure. It is produced whenever a
 * completed attachment has an issue, grouping unsupported attachment kinds
 * before falling back to readability language for supported kinds. When nothing
 * is readable because of a problem with the file itself, the headline is that
 * file's issue label, so it never claims Beaver can't read the kind of file.
 */
export function summarizeRegularItemReadability(
    infos: AttachmentReadabilityInfo[],
): RegularItemReadabilitySummary {
    const considered = infos.filter((i) => i.state !== 'checking');
    const readableCount = considered.filter((i) => i.state === 'readable').length;
    const issues = considered.filter((i) => i.state === 'unreadable' || i.state === 'blocked');
    const usable = readableCount > 0;
    const totalCount = considered.length;

    let label = '';
    let detail: string | undefined;
    if (issues.length > 0) {
        const unsupportedLabel = summarizeUnsupportedAttachments(issues);
        if (unsupportedLabel && issues.every(isTypeProblem)) {
            return {
                usable,
                readableCount,
                totalCount,
                label: unsupportedLabel,
            };
        }

        const lead = issues.find((i) => i.isPrimary && !isTypeProblem(i))
            ?? issues.find((i) => !isTypeProblem(i))
            ?? issues.find((i) => i.isPrimary)
            ?? issues[0];
        const descriptor = attachmentDescriptor(lead);
        if (usable) {
            label = descriptor
                ? uiText(`Some ${descriptor} attachments can't be read`, `部分${descriptor}附件无法读取`)
                : uiText("Some attachments can't be read", "部分附件无法读取");
        } else if (isFileProblem(lead) || (lead.statusCode === 'pdf_needs_ocr' && issues.length === 1)) {
            // A lone scan's own label says why OCR doesn't read it and what still works.
            label = attachmentIssueLabel(lead);
            detail = attachmentIssueDetail(lead);
        } else {
            label = descriptor
                ? uiText(`Beaver can't read ${descriptor} attachments`, `Beaver 无法读取${descriptor}附件`)
                : uiText("Beaver can't read the attachments", "Beaver 无法读取这些附件");
        }
    }

    return { usable, readableCount, totalCount, label, ...(detail ? { detail } : {}) };
}
