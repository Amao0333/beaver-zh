import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { AlertIcon, CancelIcon, Icon } from '../icons/icons';
import IconButton from '@beaver/agent-ui/primitives/IconButton';

interface HighTokenUsageWarningBarProps {
    onNewThread: (e: React.MouseEvent) => void;
    onDismiss: (e: React.MouseEvent) => void;
}

/** A dismissible suggestion for long conversations. */
const HighTokenUsageWarningBar: React.FC<HighTokenUsageWarningBarProps> = ({
    onNewThread,
    onDismiss,
}) => {
    const [isNewThreadLinkHovered, setIsNewThreadLinkHovered] = React.useState(false);

    return (
        <div className="composer-docked-bar high-token-usage-warning-bar display-flex flex-row items-start px-3 py-15 gap-2">
            <Icon icon={AlertIcon} className="font-color-secondary scale-10 mt-010" />
            <span className="font-color-secondary text-sm">
                {uiText("This conversation is getting long.", "本次对话已较长。")}
                {' '}
                <a
                    href="#"
                    className={`${isNewThreadLinkHovered ? 'font-color-primary' : 'font-color-secondary'} transition text-sm text-underline`}
                    onMouseEnter={() => setIsNewThreadLinkHovered(true)}
                    onMouseLeave={() => setIsNewThreadLinkHovered(false)}
                    onFocus={() => setIsNewThreadLinkHovered(true)}
                    onBlur={() => setIsNewThreadLinkHovered(false)}
                    onClick={(e) => {
                        e.preventDefault();
                        onNewThread(e);
                    }}
                >
                    {uiText("Start a new thread", "新建对话")}
                </a>
                {' '}{uiText("to help Beaver stay focused on your question.", "可以帮助 Beaver 专注于当前问题。")}
            </span>
            <div className="flex-1" />
            <IconButton
                variant="ghost-secondary"
                icon={CancelIcon}
                ariaLabel={uiText("Dismiss long conversation tip", "关闭长对话提示")}
                onClick={onDismiss}
                className="scale-85 mt-010"
            />
        </div>
    );
};

export default HighTokenUsageWarningBar;
