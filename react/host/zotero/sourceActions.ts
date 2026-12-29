import { uiText } from '../../../src/utils/uiText';
import { logger } from '@beaver/agent-core/platform/logger';
import { store } from '../../store';
import { addPopupMessageAtom } from '../../utils/popupMessageUtils';

/** Surface a transient warning when an external file can't be opened here. */
function notifyExternalFileUnavailable(): void {
    try {
        store.set(addPopupMessageAtom, {
            id: 'external-file-unavailable',
            type: 'warning',
            title: uiText('File Not Available', "文件不可用"),
            text: uiText('This file is not available on this computer. It was removed or attached on another device.', "此电脑上没有该文件。文件可能已被移除，或在另一设备上添加。"),
        });
    } catch (e) {
        logger(`notifyExternalFileUnavailable: failed to surface popup: ${e}`, 2);
    }
}

/**
 * A navigation target (item, collection, annotation, saved action, tag, or the
 * object an in-prose link names) that was rendered from persisted run history
 * but does not exist on this computer.
 */
export type UnavailableReferenceKind = 'item' | 'collection' | 'search' | 'view' | 'annotation' | 'action' | 'tag' | 'link' | 'table' | 'table_cell';
export type UnavailableReferenceCause = 'missing' | 'library_unavailable';

const UNAVAILABLE_REFERENCE_COPY: Record<UnavailableReferenceKind, { title: string; text: string }> = {
    item: {
        title: uiText('Item Not Available', "条目不可用"),
        text: uiText('This item is no longer in your Zotero library. It may have been deleted.', "此条目已不在 Zotero 文献库中，可能已被删除。"),
    },
    collection: {
        title: uiText('Collection Not Available', "分类不可用"),
        text: uiText('This collection is no longer in your Zotero library. It may have been deleted.', "此分类已不在 Zotero 文献库中，可能已被删除。"),
    },
    search: {
        title: uiText('Saved Search Not Available', "已保存的搜索不可用"),
        text: uiText('This saved search is no longer in your Zotero library. It may have been deleted.', "此搜索已不在 Zotero 文献库中，可能已被删除。"),
    },
    view: {
        title: uiText('View Not Available', "视图不可用"),
        text: uiText("This view isn't shown in your Zotero library right now.", "Zotero 文献库当前未显示此视图。"),
    },
    annotation: {
        title: uiText('Annotation Not Available', "批注不可用"),
        text: uiText('This annotation is no longer in your Zotero library. It may have been deleted.', "此批注已不在 Zotero 文献库中，可能已被删除。"),
    },
    action: {
        title: uiText('Action Not Found', "未找到快捷操作"),
        text: uiText('This action is not available on this computer. It may have been deleted or created on another device.', "此电脑上没有该操作。它可能已被删除，或在另一设备上创建。"),
    },
    tag: {
        title: uiText('Tag Not Available', "标签不可用"),
        text: uiText('This tag is no longer on any item in your Zotero libraries. It may have been renamed or removed.', "Zotero 文献库中已没有使用此标签的条目。该标签可能已被重命名或移除。"),
    },
    table: {
        title: uiText('Table Not Available', "表格不可用"),
        text: uiText('This table is no longer in your Zotero library. It may have been deleted.', "此表格已不在 Zotero 文献库中，可能已被删除。"),
    },
    table_cell: {
        title: uiText('Cell Not Available', "单元格不可用"),
        text: uiText('This item or question is no longer in the table. It may have been removed.', "表格中已没有此条目或问题，可能已移除。"),
    },
    // The link was written by the model, so unlike the other kinds the target
    // may never have existed.
    link: {
        title: uiText('Item Not Found', "未找到条目"),
        text: uiText("This link doesn't match any item or collection in your Zotero library. It may have been deleted, or the link may be incorrect.", "链接与 Zotero 文献库中的条目和分类均不匹配。目标可能已被删除，或链接有误。"),
    },
};

const LIBRARY_UNAVAILABLE_COPY: Record<Exclude<UnavailableReferenceKind, 'action' | 'table_cell'>, { title: string; text: string }> = {
    item: {
        title: uiText('Item Not Available', "条目不可用"),
        text: uiText("This item is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该条目所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    collection: {
        title: uiText('Collection Not Available', "分类不可用"),
        text: uiText("This collection is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该分类所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    search: {
        title: uiText('Saved Search Not Available', "已保存的搜索不可用"),
        text: uiText("This saved search is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该已保存的搜索所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    view: {
        title: uiText('View Not Available', "视图不可用"),
        text: uiText("This view is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该视图所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    annotation: {
        title: uiText('Annotation Not Available', "批注不可用"),
        text: uiText("This annotation is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该批注所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    table: {
        title: uiText('Table Not Available', "表格不可用"),
        text: uiText("This table is in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该表格所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    tag: {
        title: uiText('Tag Not Available', "标签不可用"),
        text: uiText("This tag was applied in a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问该标签所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
    link: {
        title: uiText('Item Not Found', "未找到条目"),
        text: uiText("This link points to a library that isn't available on this computer. It may be a group library you haven't joined on this device.", "此电脑无法访问此链接指向的内容所属的文献库。您可能尚未在此设备上加入该群组。"),
    },
};

/**
 * Surface a transient warning when a reveal/open target no longer exists.
 *
 * Request chips and other history-rendered surfaces are built from persisted
 * data, so their targets can be deleted between when a run was saved and when
 * the user clicks. Mirrors {@link notifyExternalFileUnavailable}.
 */
export function notifyReferenceUnavailable(
    kind: UnavailableReferenceKind,
    cause: UnavailableReferenceCause = 'missing',
): void {
    const copy = cause === 'library_unavailable' && kind !== 'action' && kind !== 'table_cell'
        ? LIBRARY_UNAVAILABLE_COPY[kind]
        : UNAVAILABLE_REFERENCE_COPY[kind];
    const { title, text } = copy;
    try {
        store.set(addPopupMessageAtom, {
            id: `reference-unavailable-${kind}-${cause}`,
            type: 'warning',
            title,
            text,
        });
    } catch (e) {
        logger(`notifyReferenceUnavailable: failed to surface popup: ${e}`, 2);
    }
}

/** Say why a table that exists could not be opened (no file, unreadable, no window). */
export function notifyTableOpenFailed(message: string): void {
    try {
        store.set(addPopupMessageAtom, {
            id: 'table-open-failed',
            type: 'warning',
            title: uiText('Table Not Available', "表格不可用"),
            text: message,
        });
    } catch (e) {
        logger(`notifyTableOpenFailed: failed to surface popup: ${e}`, 2);
    }
}

/** Say that the chat that made a table no longer exists. */
export function notifyTableChatUnavailable(reason: 'deleted' | 'load' = 'deleted'): void {
    try {
        store.set(addPopupMessageAtom, {
            id: 'table-chat-unavailable',
            type: 'warning',
            title: uiText('Chat Not Available', "对话不可用"),
            text: reason === 'load'
                ? uiText('Could not open the original chat. Please try again.', "无法打开原对话，请重试。")
                : uiText('The chat that made this table no longer exists. It may have been deleted.', "创建此表格的对话已不存在，可能已被删除。"),
        });
    } catch (e) {
        logger(`notifyTableChatUnavailable: failed to surface popup: ${e}`, 2);
    }
}

/**
 * Say why a tag could not be opened when the answer is "it is in more than one
 * library and this result does not say which".
 */
export function notifyTagAmbiguous(tagName: string): void {
    try {
        store.set(addPopupMessageAtom, {
            id: 'tag-ambiguous',
            type: 'warning',
            title: uiText('Tag in Several Libraries', "多个文献库中存在此标签"),
            text: uiText(`"${tagName}" is used in more than one library, and this result does not record which one. Open the library you want and filter by the tag there.`, `多个文献库中都有“${tagName}”，搜索结果未指定具体文献库。请在 Zotero 中打开相应文献库。`),
        });
    } catch (e) {
        logger(`notifyTagAmbiguous: failed to surface popup: ${e}`, 2);
    }
}

/**
 * Open a locally stored external-file copy by its ext key.
 *
 * Warns the user when the file was attached on another computer (no local copy
 * on this machine). Shared by citation activation and the cited-sources list.
 */
export async function launchExternalFile(extKey: string): Promise<void> {
    try {
        const record = await Zotero.Beaver?.db?.getExternalFileByKey(extKey);
        const path = record?.storedPath ?? null;
        if (path && (await IOUtils.exists(path).catch(() => false))) {
            Zotero.launchFile(path);
        } else {
            logger(`launchExternalFile: ext-${extKey} has no local copy`);
            notifyExternalFileUnavailable();
        }
    } catch (e) {
        logger(`launchExternalFile: failed to open external file: ${e}`, 2);
        notifyExternalFileUnavailable();
    }
}
