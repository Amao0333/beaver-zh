import React, { useCallback } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import Button from '@beaver/agent-ui/primitives/Button';
import { logger } from '@beaver/agent-core/platform/logger';
import {
    embeddingIndexStateAtom,
    forceReindexAtom,
    isEmbeddingIndexingAtom,
} from '../../atoms/embeddingIndex';
import { SettingsRow } from './components/SettingsElements';
import EmbeddingIndexProgress from '../pages/onboarding/EmbeddingIndexProgress';
import { uiText } from '../../../src/utils/uiText';

/**
 * Manual rebuild of the local metadata search index. The index maintains
 * itself and failures surface on the Search & Files page, so this is a
 * troubleshooting control: something to try when search results look stale.
 */
const RebuildSearchIndexRow: React.FC<{ hasBorder?: boolean }> = ({ hasBorder = false }) => {
    const indexState = useAtomValue(embeddingIndexStateAtom);
    const isIndexing = useAtomValue(isEmbeddingIndexingAtom);
    const forceReindex = useSetAtom(forceReindexAtom);

    const rebuild = useCallback(() => {
        if (isIndexing) return;
        logger('RebuildSearchIndexRow: user-initiated search index rebuild');
        forceReindex();
    }, [isIndexing, forceReindex]);

    const progress = isIndexing && indexState.progress > 0 ? ` (${indexState.progress}%)` : '';
    const progressLabel = isIndexing ? `${indexState.progress}%` : '';

    return (
        <>
            <SettingsRow
                title={uiText('Rebuild Search Index', '重建搜索索引')}
                hasBorder={hasBorder}
                announceDescription
                description={
                    <>
                        {uiText('Check that the local index used to search by title and abstract matches your Zotero libraries. This happens automatically; run it by hand if search results look out of date.', '检查用于按标题和摘要搜索的本地索引是否与你的 Zotero 文献库一致。此操作会自动进行；如果搜索结果看起来已过时，可手动运行。')}
                        {indexState.failedItems > 0 && (
                            <span className="display-flex font-color-yellow mt-1">
                                {uiText(`${indexState.failedItems.toLocaleString()} items failed to index`, `${indexState.failedItems.toLocaleString()} 个条目添加索引失败`)}
                            </span>
                        )}
                        {indexState.status === 'error' && indexState.error && (
                            <span className="display-flex font-color-red mt-1">
                                {uiText(`Error: ${indexState.error}`, `错误：${indexState.error}`)}
                            </span>
                        )}
                    </>
                }
                control={
                    <Button
                        variant="outline"
                        onClick={rebuild}
                        disabled={isIndexing}
                        loading={isIndexing}
                        style={{ padding: '4px 6px' }}
                    >
                        {isIndexing ? uiText(`Indexing${progress}`, `正在索引${progressLabel}`) : uiText('Rebuild', '重建')}
                    </Button>
                }
            />
            {isIndexing && indexState.phase === 'initial' && indexState.totalItems > 0 && (
                <EmbeddingIndexProgress />
            )}
        </>
    );
};

export default RebuildSearchIndexRow;
