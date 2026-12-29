import { uiText } from '../../../../../src/utils/uiText';
import React from 'react';
import { useSetAtom } from 'jotai';
import Button from '@beaver/agent-ui/primitives/Button';
import { showAllChatsAtom } from '../../../../atoms/showAllChats';
import type { FeatureTipActionsProps } from '../../../../constants/featureTips';
import DraftIcon from '../../../icons/DraftIcon';

/** Use the same title, marker and time layout as History, without interactive rows. */
const ChatDraftTipShowcase = () => (
    <div className="beaver-draft-tip font-color-secondary" aria-hidden="true">
        <div className="beaver-draft-tip__row beaver-draft-tip__reply">
            <div className="history-row-line">
                <span className="history-row-name">{uiText("Literature review", '文献综述')}</span>
                <span className="history-row-markers">
                    <DraftIcon className="thread-draft-icon" />
                </span>
                <span className="beaver-draft-tip__label text-sm">{uiText("Draft", '草稿')}</span>
            </div>
            <div className="history-row-secondary">{uiText("2 minutes ago", '2 分钟前')}</div>
        </div>
        <div className="beaver-draft-tip__row">
            <div className="history-row-line">
                <span className="history-row-name">{uiText("Research questions", '研究问题')}</span>
            </div>
            <div className="history-row-secondary">{uiText("Yesterday", '昨天')}</div>
        </div>
    </div>
);

export const ChatDraftTipActions = ({ dismiss }: FeatureTipActionsProps) => {
    const showChats = useSetAtom(showAllChatsAtom);
    return (
        <>
            <Button variant="ghost-secondary" onClick={dismiss} style={{ padding: '3px 8px' }}>
                {uiText("Got it", '知道了')}
            </Button>
            <Button variant="solid" onClick={() => { dismiss(); showChats(); }} style={{ padding: '3px 10px' }}>
                {uiText("View chats", '查看对话')}
            </Button>
        </>
    );
};

export default ChatDraftTipShowcase;
