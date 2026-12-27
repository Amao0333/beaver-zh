import React, { useState } from "react";
import { useAtomValue } from "jotai";
import { profileWithPlanAtom, dataDeletionScheduledForAtom } from "../../atoms/profile";
import { accountService } from "@beaver/agent-core/transport/clients/accountService";
import { logger } from "@beaver/agent-core/platform/logger";
import { OnboardingHeader, OnboardingFooter } from "./onboarding";
import { Icon, CancelIcon, TickIcon, LockIcon } from "../icons/icons";
import { uiText } from "../../../src/utils/uiText";

/**
 * Beta sunset acknowledgment page
 *
 * Shown when a user on the legacy cloud-processing Beta plan is transitioned
 * to the Free plan (beta account type is being discontinued).
 */
const DowngradeAcknowledgmentPage: React.FC = () => {
    const profileWithPlan = useAtomValue(profileWithPlanAtom);
    const dataDeletionScheduledFor = useAtomValue(dataDeletionScheduledForAtom);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleAcknowledge = async () => {
        if (isSubmitting || !profileWithPlan) return;

        setIsSubmitting(true);

        try {
            logger(`DowngradeAcknowledgmentPage: Acknowledging downgrade`, 2);

            // Call the service to acknowledge downgrade
            await accountService.acknowledgeDowngrade();

            // Publish the authoritative profile before advancing.
            await Zotero.Beaver.account!.invalidateProfile();

            logger(`DowngradeAcknowledgmentPage: Downgrade acknowledged`);

        } catch (error) {
            logger(`DowngradeAcknowledgmentPage: Error during acknowledgment: ${error}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Calculate days until deletion. Default mirrors the 14-day grace period
    // referenced in the Terms (tier adjustments / inactivity) when no explicit
    // date is provided by the backend.
    const getDaysUntilDeletion = (): number => {
        if (!dataDeletionScheduledFor) return 14;
        const now = new Date();
        const deletionDate = new Date(dataDeletionScheduledFor);
        const diffTime = deletionDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return Math.max(diffDays, 0);
    };

    const daysUntilDeletion = getDaysUntilDeletion();

    const getHeaderMessage = () => {
        return (
            <div className="display-flex flex-col gap-3 py-2 mt-2">
                <div className="text-lg">
                    {uiText("We're discontinuing the cloud processing Beta so we can focus development on version 0.20 and beyond. Two features that previously required the beta are now included for everyone, on both free and paid plans:", '我们将停止云端处理 Beta 版本，以便专注于 0.20 及后续版本的开发。此前仅 Beta 版本提供的两项功能，现已在免费和付费套餐中向所有用户开放：')}
                </div>
                <div className="display-flex flex-col gap-4 ml-1">
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Sentence-level citations', '句级引用')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('PDF annotations to add highlights and notes to your PDFs', 'PDF 批注：为 PDF 添加高亮和笔记')}</span>
                    </div>
                </div>
                <div className="mt-2 text-lg">
                    {uiText('Also included', '同时包含')}
                </div>
                <div className="display-flex flex-col gap-4 ml-1">
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Chat with your entire library', '与整个文献库对话')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Reading Assistant', '阅读助手')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Discover New Research', '探索新研究')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Organize and Edit your library', '整理和编辑你的文献库')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Read, Write and Edit Your Notes', '阅读、撰写和编辑笔记')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Limited free AI credits OR use your own API key', '有限的免费 AI 点数，或使用自己的 API 密钥')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Metadata & semantic search', '元数据与语义搜索')}</span>
                    </div>
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={TickIcon} className="scale-09 font-color-secondary mt-020" />
                        <span>{uiText('Local file processing', '本地文件处理')}</span>
                    </div>
                </div>
                <div className="mt-2 text-lg">
                    {uiText('No longer included', '不再包含')}
                </div>
                <div className="display-flex flex-col gap-4 ml-1">
                    <div className="display-flex flex-row gap-2 items-start">
                        <Icon icon={CancelIcon} className="scale-90 font-color-secondary mt-020" />
                        <span>{uiText('Full-text keyword and semantic search', '全文关键词与语义搜索')}</span>
                    </div>
                </div>
                <div className="font-color-secondary ml-1 mt-1">
                    {uiText('Full-text search will return as an optional add-on.', '全文搜索将作为可选附加功能重新提供。')}
                </div>
            </div>
        );
    };

    const buttonLabel = isSubmitting ? uiText("Loading...", '加载中...') : uiText("Continue to Beaver", '继续使用 Beaver');

    return (
        <div 
            id="downgrade-acknowledgment-page"
            className="display-flex flex-col flex-1 min-h-0 min-w-0"
        >
            {/* Scrollable content area */}
            <div className="overflow-y-auto scrollbar flex-1 p-4 mr-1 display-flex flex-col">
                {/* Header */}
                <OnboardingHeader title={uiText("Account update", "账号更新")} message={getHeaderMessage()}/>

                {/* Main content */}
                <div className="display-flex flex-1"/>
                <div className="display-flex flex-col gap-4">
                    {/* Data deletion notice */}
                    <div className="display-flex flex-col gap-3 p-4 rounded-lg bg-senary mt-4">
                        <div className="display-flex flex-row gap-3 items-start">
                            <Icon icon={LockIcon} className="mt-020 scale-11" />
                            <div className="display-flex flex-col gap-2">
                                <div className="font-semibold">{uiText('Privacy Notice', '隐私声明')}</div>
                                <div className="font-color-secondary">
                                    {uiText('Beaver now processes files locally on your device. Your library and PDFs are no longer synced to our servers. Chat history is stored server-side and can be exported or deleted anytime.', 'Beaver 现在会在你的设备上本地处理文件。你的文献库和 PDF 不再同步到我们的服务器。对话历史存储在服务器端，可以随时导出或删除。')}
                                </div>
                                <div className="font-color-secondary">
                                    {uiText('The copies of your files we processed during the beta will be deleted from our servers within ', '我们在 Beta 期间处理过的文件副本将在 ')}<strong>{uiText(`${daysUntilDeletion} days`, `${daysUntilDeletion} 天内`)}</strong>{uiText('. This does not affect your original files in Zotero.', '从我们的服务器删除。这不会影响你在 Zotero 中的原始文件。')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <OnboardingFooter
                buttonLabel={buttonLabel}
                isLoading={isSubmitting}
                disabled={isSubmitting}
                onButtonClick={handleAcknowledge}
                showTerms={false}
            />
        </div>
    );
};

export default DowngradeAcknowledgmentPage;
