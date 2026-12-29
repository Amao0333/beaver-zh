import { uiText } from '../../../../src/utils/uiText';
import { useSurfaceWindow } from '../../../runtime/SurfaceWindowContext';
import React, { useCallback } from 'react';
import { useSetAtom } from 'jotai';
import { ChartIcon, ChattingIcon, CancelIcon, HighlighterIcon, Icon, QuillWriteIcon } from '../../icons/icons';
import IconButton from '@beaver/agent-ui/primitives/IconButton';
import Button from '@beaver/agent-ui/primitives/Button';
import { eventManager } from '../../../events/eventManager';
import { stageActionPillAtom } from '../../../atoms/actions';
import { useActionRunner } from '../../../hooks/useActionRunner';

interface ReaderTipContentProps {
    onDismiss: () => void;
}

interface ReaderTipFeature {
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    title: string;
    description: string;
    /** Built-in action to stage in the chat input when the user clicks Try it. */
    actionId?: string;
}

const features: ReaderTipFeature[] = [
    {
        icon: ChattingIcon,
        title: uiText('Ask about this paper', '针对本文提问'),
        description: uiText('Answers grounded in the open PDF, with sentence-level citations.', '根据当前 PDF 回答，引用可定位到原文句子。'),
    },
    {
        icon: ChartIcon,
        title: uiText('Understand text, figures & tables', '解读文字、图片与表格'),
        description: uiText('Select a passage in the PDF and choose Explain, or attach a figure with an area annotation, for an instant explanation.', '在 PDF 中选中文字后点击「解释」，或通过区域批注附上图片，即可查看解读。'),
    },
    {
        icon: HighlighterIcon,
        title: uiText('Annotate the PDF', '批注 PDF'),
        description: uiText('Ask Beaver to highlight key findings or anything relevant to your work.', '请 Beaver 高亮主要发现，或标出与你的研究相关的内容。'),
        actionId: 'builtin-color-code',
    },
    {
        icon: QuillWriteIcon,
        title: uiText('Summarize it as a note', '将摘要保存为笔记'),
        description: uiText('Save a short, cited summary of the paper as a Zotero note.', '把简短的论文摘要和引用保存为 Zotero 笔记。'),
        actionId: 'builtin-summarize',
    },
];

const ReaderTipContent: React.FC<ReaderTipContentProps> = ({ onDismiss }) => {
    const surfaceWindow = useSurfaceWindow();
    const { isBusy } = useActionRunner();
    const stageActionPill = useSetAtom(stageActionPillAtom);

    const handleOpenBeaver = () => {
        eventManager.dispatch('toggleChat', { forceOpen: true });
        onDismiss();
    };

    const handleLearnMore = () => {
        Zotero.launchURL('https://www.beaverapp.ai/docs/zotero-reader');
    };

    const handleTryAction = useCallback((actionId: string) => {
        if (isBusy) return;
        eventManager.dispatch('toggleChat', { forceOpen: true });
        stageActionPill({
            actionId,
            targetType: 'attachment',
            targetWindow: surfaceWindow,
        });
        onDismiss();
    }, [isBusy, onDismiss, stageActionPill]);

    return (
        <div className="display-flex flex-col gap-5 w-full">
            <div className="display-flex flex-col gap-05 w-full">
                <div className="display-flex flex-row items-center justify-between w-full">
                    <span className="text-base font-semibold font-color-secondary">
                        Beaver
                    </span>
                    <IconButton
                        icon={CancelIcon}
                        variant="ghost-secondary"
                        onClick={onDismiss}
                    />
                </div>

                <div className="font-color-primary text-xl font-semibold">
                    {uiText("Reading assistant", '阅读助手')}
                </div>
            </div>

            <div className="display-flex flex-col gap-4">
                {features.map((feature) => (
                    <div key={feature.title} className="display-flex flex-row gap-3 items-start">
                        <div className="flex-shrink-0">
                            <Icon icon={feature.icon} className="scale-11 mt-020 font-color-primary" />
                        </div>
                        <div className="display-flex flex-col gap-05">
                            <span className="font-color-primary text-base font-medium">
                                {feature.title}
                            </span>
                            <span className="font-color-secondary text-sm">
                                {feature.description}
                                {feature.actionId && (
                                    <>
                                        {' '}
                                        <button
                                            type="button"
                                            className={`text-link text-sm p-0 border-0 bg-transparent inline ${isBusy ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                                            style={{ opacity: isBusy ? 0.5 : 1 }}
                                            onClick={() => handleTryAction(feature.actionId!)}
                                            disabled={isBusy}
                                        >
                                            {uiText("Try it →", '试一试 →')}
                                        </button>
                                    </>
                                )}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            <div
                className="display-flex flex-row items-center justify-between gap-2 pt-3"
                style={{ borderTop: '1px solid var(--fill-quinary)' }}
            >
                <Button
                    variant="ghost-secondary"
                    onClick={handleLearnMore}
                >
                    {uiText("Learn more", '了解更多')}
                </Button>
                <Button
                    variant="solid"
                    onClick={handleOpenBeaver}
                    className="items-center"
                    style={{ padding: '4px 10px', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem' }}
                >
                    {uiText("Open Beaver", '打开 Beaver')}
                </Button>
            </div>
        </div>
    );
};

export default ReaderTipContent;
