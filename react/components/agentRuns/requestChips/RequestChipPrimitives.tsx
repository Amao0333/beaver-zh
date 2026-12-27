import { uiText } from '../../../../src/utils/uiText';
import React from 'react';
import { CSSIcon, CSSItemTypeIcon, Icon, LibraryIcon, NoteIcon, HighlighterIcon, PinIcon, FileViewIcon, ExternalLinkIcon, TableIcon } from '../../icons/icons';
import { ZoteroIcon, ZOTERO_ICONS } from '../../icons/ZoteroIcon';
import { getHost } from '@beaver/agent-ui/host';
import type { ZoteroItemReference } from '@beaver/agent-core/types/zotero';
import type { ContentKind } from '@beaver/agent-core/types/zotero';
import { truncateText } from '@beaver/agent-ui/utils/stringUtils';
import { ANNOTATION_ICON_BY_TYPE, ANNOTATION_TEXT_BY_TYPE } from '../../../utils/annotationDisplay';
import type { QuoteAttachment, ValidAnnotationType, ExternalFileContentKind, ViewAttachment } from '@beaver/agent-core/types/attachments/apiTypes';
import { ChipWithPopup, type ChipPopupContent, type ChipPopupSubtitle } from '@beaver/agent-ui/chat/ChipPopup';
import { collectionMenuItems } from '@beaver/agent-ui/chat/useItemContextMenu';
import type { MenuItem } from '@beaver/agent-ui/primitives/ContextMenu';
import { useRemoveContextMenu } from '../../../hooks/useRemoveContextMenu';
import { ChipButton } from './ChipButton';
import { ChipRemovableIcon } from './ChipRemovableIcon';
import { useSurfaceWindow } from '../../../runtime/SurfaceWindowContext';

const MAX_CHIP_TEXT_LENGTH = 30;

/**
 * A stored table as a request chip. Carries the table glyph rather than the
 * snapshot glyph of its Zotero item so it reads as the same thing the table
 * cards and the artifacts list show; clicking opens it in the Beaver tab.
 *
 * `unavailable` marks a table that cannot be read here; its reason, and any
 * feedback from opening it, show in the hover card, never beside the chip.
 * A table whose files only need downloading is not marked invalid.
 */
export function TableChip({
    title,
    tableKey,
    remove,
    unavailable,
}: {
    title: string;
    tableKey: string;
    remove?: ChipRemoveConfig;
    unavailable?: { reason: string; openable?: boolean } | null;
}) {
    const [feedback, setFeedback] = React.useState('');
    const surfaceWindow = useSurfaceWindow();
    const invalid = Boolean(unavailable && !unavailable.openable);
    const label = title || uiText("Table", "表格");
    const status = feedback || unavailable?.reason;
    return (
        <ChipShell
            icon={tableChipIcon}
            label={truncateText(label, MAX_CHIP_TEXT_LENGTH)}
            invalid={invalid}
            popup={{
                icon: tableChipIcon,
                title: label,
                status: status ? { label: status } : null,
                action: invalid ? null : { icon: TableIcon, label: uiText("Open table", "打开表格") },
            }}
            remove={remove}
            onClick={() => {
                // Failures are reported by the host; warnings show in the opened table.
                const open = getHost().navigation?.openTable;
                if (!open) { setFeedback(uiText("Table provider unavailable.", "表格服务不可用。")); return; }
                setFeedback('');
                void open(tableKey, surfaceWindow, { onDownload: () => setFeedback(uiText("Downloading table…", "正在下载表格…")) })
                    .then(() => setFeedback(''))
                    .catch(() => setFeedback(uiText("Table provider unavailable.", "表格服务不可用。")));
            }}
        />
    );
}

const tableChipIcon = (
    <span className="scale-95 display-flex">
        <Icon icon={TableIcon} />
    </span>
);

const MAX_PASSAGE_PREVIEW_LENGTH = 160;

/**
 * Makes a chip removable. Passed only while the parent message is being
 * edited; omitted, the chip is the read-only history affordance.
 */
export interface ChipRemoveConfig {
    onRemove: () => void;
    /** Omitted when there is nothing else to remove. */
    onRemoveAll?: () => void;
}

function attachmentIconName(contentKind?: ContentKind | ExternalFileContentKind | null): string {
    switch (contentKind) {
        case 'pdf':
            return 'attachmentPDF';
        case 'epub':
            return 'attachmentEPUB';
        case 'snapshot':
            return 'attachmentSnapshot';
        case 'image':
            return 'attachmentImage';
        case 'text':
        default:
            return 'attachmentFile';
    }
}

/**
 * Shared chip body. `remove` adds the hover "x" and the Remove context menu;
 * `itemRef` adds the host's item menu (show in library, open, show file) and
 * `menuItems` fixed entries for objects that are not items.
 */
function ChipShell({
    icon,
    label,
    trailing,
    popup,
    onClick,
    remove,
    itemRef,
    menuItems,
    className = '',
    ariaLabel,
    invalid = false,
}: {
    icon: React.ReactNode;
    label: string;
    trailing?: React.ReactNode;
    popup?: ChipPopupContent | null;
    onClick?: () => void;
    remove?: ChipRemoveConfig;
    itemRef?: ZoteroItemReference;
    menuItems?: MenuItem[];
    /** Marks a source that cannot be used: red outline and label. */
    invalid?: boolean;
    className?: string;
    ariaLabel?: string;
}) {
    const { isRemoveMenuOpen, contextMenuHandlers, removeHandlers, removeMenu } = useRemoveContextMenu({
        onRemove: () => remove?.onRemove(),
        onRemoveAll: remove?.onRemoveAll,
        canEdit: Boolean(remove),
        itemRef,
        extraMenuItems: menuItems,
    });

    const button = (
        <ChipButton onClick={onClick} className={invalid ? 'border-red' : className} aria-label={ariaLabel} {...contextMenuHandlers}>
            {remove ? (
                <ChipRemovableIcon
                    normalIcon={icon}
                    removeHandlers={removeHandlers}
                    removeMenuOpen={isRemoveMenuOpen}
                />
            ) : (
                icon
            )}
            <span className={`truncate${invalid ? ' font-color-red' : ''}`} dir="auto">{label}</span>
            {trailing}
        </ChipButton>
    );

    return (
        <>
            {popup ? (
                <ChipWithPopup popup={popup} suppressed={isRemoveMenuOpen}>
                    {button}
                </ChipWithPopup>
            ) : (
                button
            )}
            {removeMenu}
        </>
    );
}

/** The trailing glyph that marks a chip as a search filter rather than an attachment. */
const filterGlyph = (
    <CSSIcon name="filter" className="icon-16 scale-60 mt-015 -ml-1" style={{ fill: 'var(--fill-tertiary)' }} />
);

function compactQuoteSource(source: string): string {
    const limit = 40;
    if (source.length <= limit) return source;
    const year = source.match(/ \d{4}$/)?.[0] ?? '';
    return source.slice(0, limit - year.length).trimEnd() + '…' + year;
}

/** Live passages become durable quotes when clicked or submitted. */
export function QuoteChip({ quote, onAttach, remove }: {
    quote: QuoteAttachment;
    onAttach?: () => void;
    remove?: ChipRemoveConfig;
}) {
    const text = quote.text.trim().replace(/\s+/g, ' ');
    const page = quote.page_label || quote.page;
    const parent = quote.parent_item;
    // Prefer the file's own label over the placeholder for an unnamed parent.
    const source = parent?.display_name?.trim().replace(/^Unknown Author(?: \d{4})?$/, '')
        || parent?.title?.trim() || quote.attachment?.title?.trim() || quote.attachment?.filename?.trim()
        || (quote.content_kind === 'snapshot' ? uiText("Snapshot", "网页快照") : quote.content_kind.toUpperCase());
    const excerpt = truncateText(text, 22);
    const pageLabel = page ? `(p.${page})` : '';
    const heading = onAttach ? uiText("Text Selection", "选中的文字") : uiText(`From ${compactQuoteSource(source)}`, `来自 ${compactQuoteSource(source)}`);
    const pageSuffix = pageLabel ? ` ${pageLabel}` : '';
    const reveal = () => {
        const navigation = getHost().navigation;
        if (navigation?.openQuote) void navigation.openQuote(quote);
        else void navigation?.openSource(quote.source);
    };
    const icon = <span className="quote-glyph" aria-hidden="true">“</span>;
    const openLabel = quote.position ? uiText("Show quote in document", "在文档中显示引文") : uiText("Open source document", "打开原文");
    return (
        <ChipShell
            className={onAttach ? 'quote-chip live-quote' : 'quote-chip'}
            ariaLabel={`${onAttach ? uiText("Keep selection", "保留所选文字") : openLabel}, ${excerpt}, ${source}${pageSuffix}`}
            icon={icon}
            label={excerpt}
            trailing={pageLabel && <span className="whitespace-nowrap">{pageLabel}</span>}
            popup={{
                icon,
                title: heading + pageSuffix,
                subtitle: { text: truncateText(text, MAX_PASSAGE_PREVIEW_LENGTH) },
                action: onAttach ? { icon: PinIcon, label: uiText("Click to keep this quote", "点击保留这段引文") } : { icon: FileViewIcon, label: openLabel },
            }}
            onClick={onAttach ?? reveal}
            menuItems={[{ label: openLabel, icon: FileViewIcon, onClick: reveal }]}
            remove={remove}
        />
    );
}

export function ItemChip({
    label,
    itemType,
    contentKind,
    itemRef,
    isAttachment,
    subtitle,
    remove,
}: {
    label?: string | null;
    itemType?: string | null;
    contentKind?: ContentKind | null;
    itemRef: ZoteroItemReference;
    isAttachment: boolean;
    subtitle?: ChipPopupSubtitle | null;
    remove?: ChipRemoveConfig;
}) {
    const iconName = isAttachment ? attachmentIconName(contentKind) : itemType || 'document';
    const displayName = label || (isAttachment ? uiText("Attachment", "附件") : uiText("Item", "条目"));
    return (
        <ChipShell
            icon={
                <span className="scale-80">
                    <CSSItemTypeIcon itemType={iconName} />
                </span>
            }
            label={truncateText(displayName, MAX_CHIP_TEXT_LENGTH)}
            popup={{
                icon: <CSSItemTypeIcon itemType={iconName} className="scale-90" />,
                title: displayName,
                subtitle,
                action: { icon: LibraryIcon, label: uiText("Reveal in library", "在文献库中显示") },
            }}
            onClick={() => getHost().navigation?.revealInLibrary(itemRef)}
            remove={remove}
            itemRef={itemRef}
        />
    );
}

export function AnnotationChip({
    annotationType,
    color,
    annotationRef,
    title,
    remove,
}: {
    annotationType: ValidAnnotationType | string;
    color?: string;
    annotationRef: ZoteroItemReference;
    title?: string;
    remove?: ChipRemoveConfig;
}) {
    const icon = ANNOTATION_ICON_BY_TYPE[annotationType] || ZOTERO_ICONS.ANNOTATION;
    const typeLabel = ANNOTATION_TEXT_BY_TYPE[annotationType] || uiText("Annotation", "批注");
    return (
        <ChipShell
            icon={<ZoteroIcon icon={icon} size={14} style={color ? { color } : undefined} />}
            label={typeLabel}
            popup={buildAnnotationChipPopup({ annotationType, color, title })}
            onClick={() => getHost().navigation?.openAnnotation(annotationRef)}
            remove={remove}
            itemRef={annotationRef}
        />
    );
}

export function buildAnnotationChipPopup({
    annotationType,
    color,
    title,
}: {
    annotationType: ValidAnnotationType | string;
    color?: string;
    title?: string;
}): ChipPopupContent {
    const icon = ANNOTATION_ICON_BY_TYPE[annotationType] || ZOTERO_ICONS.ANNOTATION;
    const typeLabel = ANNOTATION_TEXT_BY_TYPE[annotationType] || uiText("Annotation", "批注");
    const tooltipText = title ? truncateText(title.replace(/\s+/g, ' ').trim(), MAX_PASSAGE_PREVIEW_LENGTH) : '';
    return {
        icon: <ZoteroIcon icon={icon} size={16} style={color ? { color } : undefined} />,
        title: typeLabel,
        subtitle: tooltipText ? { text: tooltipText } : null,
        action: { icon: HighlighterIcon, label: uiText("Open annotation in PDF", "在 PDF 中打开批注") },
    };
}

export function NoteChip({
    title,
    noteRef,
    subtitle,
    remove,
}: {
    title?: string | null;
    noteRef: ZoteroItemReference;
    subtitle?: ChipPopupSubtitle | null;
    remove?: ChipRemoveConfig;
}) {
    const displayName = title || uiText("Untitled Note", "未命名笔记");
    return (
        <ChipShell
            icon={
                <span className="scale-80">
                    <CSSItemTypeIcon itemType="note" />
                </span>
            }
            label={truncateText(displayName, MAX_CHIP_TEXT_LENGTH)}
            popup={{
                icon: <CSSItemTypeIcon itemType="note" className="scale-90" />,
                title: displayName,
                subtitle,
                action: { icon: NoteIcon, label: uiText("Open note", "打开笔记") },
            }}
            onClick={() => getHost().navigation?.openSource(noteRef)}
            remove={remove}
            itemRef={noteRef}
        />
    );
}

export function CollectionChip({
    name,
    collectionRef,
    isFilter = false,
    remove,
}: {
    name: string;
    collectionRef: ZoteroItemReference;
    /** True for collections used to scope the search (vs. an explicit attachment). */
    isFilter?: boolean;
    remove?: ChipRemoveConfig;
}) {
    return (
        <ChipShell
            icon={
                <span className="scale-90">
                    <CSSIcon name="collection" className="icon-16" />
                </span>
            }
            label={truncateText(name, 20)}
            popup={{
                icon: (
                    <span className="scale-90">
                        <CSSIcon name="collection" className="icon-16" />
                    </span>
                ),
                title: name,
                subtitle: { text: isFilter ? uiText("Search filter", "搜索筛选条件") : uiText("Collection", "分类") },
                action: { icon: LibraryIcon, label: uiText("Reveal in library", "在文献库中显示") },
            }}
            onClick={() => getHost().navigation?.revealCollection(collectionRef)}
            remove={remove}
            menuItems={collectionMenuItems(collectionRef)}
        />
    );
}

/**
 * Collections-pane icon and description of a saved search or built-in view.
 * Zotero's collections-tree icon names match the row types.
 */
export function viewChipDisplay(view: ViewAttachment): { iconName: string; kindLabel: string } {
    if (view.type === 'saved_search') return { iconName: 'search', kindLabel: uiText("Saved search", "已保存的搜索") };
    return { iconName: view.special_collection, kindLabel: uiText("Library view", "文献库视图") };
}

export function ViewChip({
    view,
    remove,
}: {
    view: ViewAttachment;
    remove?: ChipRemoveConfig;
}) {
    const { iconName, kindLabel } = viewChipDisplay(view);
    const icon = (
        <span className="scale-90">
            <CSSIcon name={iconName} className="icon-16" />
        </span>
    );
    return (
        <ChipShell
            icon={icon}
            label={truncateText(view.name, 20)}
            popup={{
                icon,
                title: view.name,
                subtitle: { text: kindLabel },
                action: { icon: LibraryIcon, label: uiText("Reveal in library", "在文献库中显示") },
            }}
            onClick={() => void getHost().navigation?.revealView?.(view)}
            remove={remove}
        />
    );
}

export function LibraryChip({
    name,
    libraryId,
    remove,
}: {
    name: string;
    libraryId: number;
    remove?: ChipRemoveConfig;
}) {
    return (
        <ChipShell
            icon={
                <span className="scale-90">
                    <CSSIcon name="library" className="icon-16" />
                </span>
            }
            label={truncateText(name, 20)}
            trailing={filterGlyph}
            onClick={() => getHost().navigation?.revealLibrary(libraryId)}
            remove={remove}
        />
    );
}

export function TagChip({
    tag,
    color,
    remove,
}: {
    tag: string;
    color?: string | null;
    remove?: ChipRemoveConfig;
}) {
    return (
        <ChipShell
            icon={
                <CSSIcon
                    name="tag"
                    className="icon-16 scale-80"
                    style={color ? { color } : undefined}
                />
            }
            label={truncateText(tag, 20)}
            trailing={filterGlyph}
            remove={remove}
        />
    );
}

export function ExternalFileChip({
    extKey,
    filename,
    contentKind,
    remove,
}: {
    extKey: string;
    filename: string;
    contentKind: ExternalFileContentKind;
    remove?: ChipRemoveConfig;
}) {
    const iconName = attachmentIconName(contentKind);
    return (
        <ChipShell
            icon={
                <span className="scale-80">
                    <CSSItemTypeIcon itemType={iconName} />
                </span>
            }
            label={truncateText(filename, MAX_CHIP_TEXT_LENGTH)}
            popup={{
                icon: <CSSItemTypeIcon itemType={iconName} className="scale-90" />,
                title: filename,
                subtitle: { text: uiText("External file", "外部文件") },
                action: { icon: ExternalLinkIcon, label: uiText("Open external file", "打开外部文件"), iconClassName: 'scale-75' },
            }}
            onClick={() => getHost().navigation?.launchExternalFile(extKey)}
            remove={remove}
        />
    );
}
