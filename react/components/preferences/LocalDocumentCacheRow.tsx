import React, { useCallback, useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import Button from '@beaver/agent-ui/primitives/Button';
import { hasSearchIndexAccessAtom } from '../../atoms/profile';
import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import { useDocumentVisible } from '../../hooks/useDocumentVisible';
import { logger } from '@beaver/agent-core/platform/logger';
import type { DocumentCacheStats } from '../../../src/services/documentCache';
import { clearDocumentCache } from '../../../src/services/backgroundProcessing/resetLocalState';
import { SettingsRow } from './components/SettingsElements';
import { plural } from './processingStatusSentence';
import { uiText } from '../../../src/utils/uiText';

/** Re-read cadence while the cache cannot be read, and once it can. */
const CACHE_STATS_RETRY_MS = 5_000;
const CACHE_STATS_REFRESH_MS = 30_000;

/** Format a byte count with one decimal in the largest fitting binary unit. */
export function formatBytes(bytes: number): string {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB';
    const units = ['bytes', 'KB', 'MB', 'GB', 'TB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}

function describeCache(cache: DocumentCacheStats): string {
    const size = formatBytes(cache.payload_total_bytes);
    if (typeof cache.cached_document_count !== 'number') return size;
    return uiText(`${plural(cache.cached_document_count, 'document')} (${size})`, `${cache.cached_document_count.toLocaleString()} 个文档（${size}）`);
}

/**
 * Size of the text Beaver extracted from attachments, with a Clear action.
 * Lives under Storage on the Advanced page beside the other data Beaver keeps
 * on this computer. Clearing is safe for the originals and for the server
 * search index. Native text is read again on next use; prepared OCR text stays.
 */
const LocalDocumentCacheRow: React.FC<{ hasBorder?: boolean }> = ({ hasBorder = false }) => {
    const surfaceWindow = useSurfaceWindow();
    const visible = useDocumentVisible(surfaceWindow.document);
    const hasSearchAccess = useAtomValue(hasSearchIndexAccessAtom);
    const [cache, setCache] = useState<DocumentCacheStats | null | undefined>(undefined);
    const [clearing, setClearing] = useState(false);
    const [cleared, setCleared] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        try {
            setCache(await Zotero.Beaver?.documentCache?.getStats() ?? null);
        } catch (err) {
            logger(`LocalDocumentCacheRow: failed to read cache stats: ${err}`, 1);
            setCache(null);
        }
    }, []);

    // Reads stop while the window is minimized or occluded; becoming visible
    // again re-reads at once and restarts the cadence below.
    useEffect(() => {
        if (visible) void refresh();
    }, [refresh, visible]);

    // The cache service is attached late in startup and a read can fail
    // transiently, so keep re-reading while the row has nothing to show;
    // otherwise re-read slowly so the size tracks background processing. An
    // interval, not a timeout: a failed read leaves `cache` at null, which
    // would never re-trigger a state-keyed timeout.
    useEffect(() => {
        if (cache === undefined || !visible) return;
        const timer = surfaceWindow.setInterval(
            () => void refresh(),
            cache === null ? CACHE_STATS_RETRY_MS : CACHE_STATS_REFRESH_MS,
        );
        return () => surfaceWindow.clearInterval(timer);
    }, [cache, refresh, surfaceWindow, visible]);

    const clear = useCallback(async () => {
        if (!cache) return;
        const notes = [
            uiText('Your original files are not affected. Beaver reads a file again the next time it is needed.', '你的原始文件不受影响。下次需要时，Beaver 会重新读取文件。'),
            uiText('Prepared OCR text is retained, including after cloud access ends.', '已准备好的 OCR 文本会被保留，即使云访问结束后也是如此。'),
            hasSearchAccess ? uiText('Your full-text search index is not affected.', '你的全文搜索索引不受影响。') : null,
        ].filter(Boolean).join(' ');
        const buttonIndex = Zotero.Prompt.confirm({
            window: surfaceWindow,
            title: uiText('Clear Local Document Cache?', '清除本地文档缓存？'),
            text: uiText(`Clear extracted text from ${describeCache(cache)}?\n\n${notes}`, `要清除 ${describeCache(cache)} 的已提取文本吗？\n\n${notes}`),
            button0: uiText('Clear', '清除'),
            // Cancel at button1 so Escape/dialog-close routes here.
            button1: Zotero.Prompt.BUTTON_TITLE_CANCEL,
            defaultButton: 1,
        });
        if (buttonIndex !== 0) return;
        setClearing(true);
        setCleared(false);
        setError(null);
        try {
            await clearDocumentCache();
            setCleared(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : uiText('Could not clear the local cache.', '无法清除本地缓存。'));
        } finally {
            await refresh();
            setClearing(false);
        }
    }, [cache, hasSearchAccess, refresh, surfaceWindow]);

    return (
        <SettingsRow
            title={uiText('Local Document Cache', '本地文档缓存')}
            hasBorder={hasBorder}
            announceDescription
            description={
                <>
                    {uiText('Text Beaver has read from your attachments, kept so it can respond faster.', 'Beaver 从你的附件中读取的文本，保留下来以便更快响应。')}
                    <span className="display-flex mt-1">
                        {cache === undefined ? uiText('Checking local storage…', '正在检查本地存储…') : cache === null ? uiText('Cache status unavailable', '缓存状态不可用') : describeCache(cache)}
                    </span>
                    {!!cache?.ocr_repreparation_required_count && <span role="status" className="display-flex mt-1">
                        {uiText(`${plural(cache.ocr_repreparation_required_count, 'prepared scan')} need re-preparation after an extraction update. Their cached data is retained and will not be served until compatible preparation is available.`, `${cache.ocr_repreparation_required_count.toLocaleString()} 个已准备好的扫描件在提取功能更新后需要重新准备。其缓存数据会被保留，在兼容版本可用之前不会被提供。`)}
                    </span>}
                    {cleared && <span role="status" className="display-flex mt-1">
                        {uiText('Cache cleared. Prepared OCR text is retained. Other files will be read again when needed. To prepare them ahead of time, enable Background Processing and use Rebuild cache under Cached text once pending processing has finished.', '缓存已清除。已准备的 OCR 文本会被保留。其他文件会在需要时重新读取。如需提前准备，请启用后台处理，并在待处理任务完成后使用「已缓存的文本」下的「重建缓存」。')}
                    </span>}
                    {error && <span role="alert" className="display-flex font-color-red mt-1">{error}</span>}
                </>
            }
            control={
                <Button
                    variant="outline"
                    onClick={clear}
                    disabled={clearing || !cache || (cache.metadata_count === 0 && cache.payload_count === 0)}
                    loading={clearing}
                    style={{ padding: '4px 6px' }}
                >
                    {uiText('Clear…', '清除…')}
                </Button>
            }
        />
    );
};

export default LocalDocumentCacheRow;
