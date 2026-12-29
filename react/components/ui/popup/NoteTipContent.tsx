import { uiText } from '../../../../src/utils/uiText';
import React from 'react';
import { CancelIcon } from '../../icons/icons';
import IconButton from '@beaver/agent-ui/primitives/IconButton';
import Button from '@beaver/agent-ui/primitives/Button';
import { eventManager } from '../../../events/eventManager';

interface NoteTipContentProps {
    onDismiss: () => void;
}

const NoteTipContent: React.FC<NoteTipContentProps> = ({ onDismiss }) => {
    const handleOpenBeaver = () => {
        eventManager.dispatch('toggleChat', { forceOpen: true });
        onDismiss();
    };

    return (
        <div className="display-flex flex-col gap-3 w-full">
            {/* Header: logo + name + dismiss */}
            <div className="display-flex flex-row items-center justify-between w-full">
                <div className="display-flex flex-row gap-2 items-center">
                    <img
                        src="chrome://beaver/content/icons/beaver.png"
                        style={{ width: '2rem', height: '2rem' }}
                        alt="Beaver"
                    />
                    <span className="font-color-primary text-xl font-medium">
                        Beaver
                    </span>
                </div>
                <IconButton
                    icon={CancelIcon}
                    variant="ghost-secondary"
                    onClick={onDismiss}
                />
            </div>

            {/* Primary text */}
            <div className="font-color-secondary text-base">
                {uiText("Use Beaver as a writing assistant for your Zotero notes.", '用 Beaver 辅助撰写 Zotero 笔记。')}
            </div>

            {/* Secondary text */}
            <div className="font-color-tertiary text-base">
                {uiText("Summarize papers, draft sections, and find citations while you write.", '边写边总结论文、起草段落和查找引文。')}
            </div>

            {/* CTA button */}
            <Button
                variant="solid"
                onClick={handleOpenBeaver}
                className="items-center"
                style={{ padding: '4px 6px', width: '100%', alignItems: 'center', justifyContent: 'center', fontSize: "0.95rem" }}
            >
                {uiText("Open Beaver →", '打开 Beaver →')}
            </Button>
        </div>
    );
};

export default NoteTipContent;
