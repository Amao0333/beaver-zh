import { uiText } from '../../../../src/utils/uiText';
import React, { useState } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { 
    embeddingIndexStateAtom, 
    forceReindexAtom,
    isEmbeddingIndexingAtom,
    hasEmbeddingIndexErrorAtom,
    hasFailedEmbeddingsAtom
} from "../../../atoms/embeddingIndex";
import IconButton from "@beaver/agent-ui/primitives/IconButton";
import { AlertIcon, SyncIcon } from "../../icons/icons";
import Tooltip from "@beaver/agent-ui/primitives/Tooltip";
import { logger } from "@beaver/agent-core/platform/logger";


/**
 * Button that shows embedding index status and allows manual reindex.
 * 
 * Shows:
 * - Spinning icon when indexing
 * - Alert icon when there's an error or failed items
 * - Hidden when idle with no issues
 */
const EmbeddingIndexStatusButton: React.FC = () => {
    const [isHovered, setIsHovered] = useState(false);
    
    const indexState = useAtomValue(embeddingIndexStateAtom);
    const isIndexing = useAtomValue(isEmbeddingIndexingAtom);
    const hasError = useAtomValue(hasEmbeddingIndexErrorAtom);
    const hasFailedItems = useAtomValue(hasFailedEmbeddingsAtom);
    const forceReindex = useSetAtom(forceReindexAtom);
    
    // Handle manual reindex button click
    const handleReindexClick = () => {
        if (!isIndexing) {
            logger(`EmbeddingIndexStatusButton: User-initiated reindex`);
            forceReindex();
        }
    };
    
    // Only show when indexing, has error, or has failed items
    if (!isIndexing && !hasError && !hasFailedItems) return null;
    
    // Determine which icon to show
    const icon = isIndexing ? SyncIcon : (isHovered ? SyncIcon : AlertIcon);
    const iconClassName = isIndexing 
        ? "animate-spin" 
        : (isHovered ? "" : "font-color-red");
    
    // Build tooltip content
    let tooltipContent = uiText("Rebuild Search Index", "重建搜索索引");
    let secondaryContent: string | undefined;
    
    if (isIndexing) {
        const progress = indexState.progress > 0 ? ` (${indexState.progress}%)` : '';
        tooltipContent = uiText(`Indexing${progress}`, `正在建立索引${progress}`);
    } else if (hasError) {
        tooltipContent = uiText("Indexing Error", "索引错误");
        secondaryContent = indexState.error || uiText("Click to retry", "点击重试");
    } else if (hasFailedItems) {
        tooltipContent = uiText(`${indexState.failedItems} items failed to index`, `${indexState.failedItems} 个条目建立索引失败`);
        secondaryContent = uiText("Click to retry indexing", "点击重新建立索引");
    }
    
    return (
        <Tooltip
            content={tooltipContent}
            secondaryContent={secondaryContent}
            showArrow
            singleLine
        >
            <div
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <IconButton
                    icon={icon}
                    onClick={handleReindexClick}
                    className="scale-13"
                    iconClassName={iconClassName}
                    ariaLabel={isIndexing ? uiText("Indexing...", "正在建立索引…") : uiText("Rebuild Search Index", "重建搜索索引")}
                    disabled={isIndexing}
                />
            </div>
        </Tooltip>
    );
};

export default EmbeddingIndexStatusButton;

