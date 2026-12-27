import React, { useState } from "react";
import { useAtomValue } from "jotai";
import { profileWithPlanAtom } from "../../atoms/profile";
import { userAtom } from "../../atoms/auth";
import { accountService } from "@beaver/agent-core/transport/clients/accountService";
import { logger } from "@beaver/agent-core/platform/logger";
import { setPref } from "../../../src/utils/prefs";
import { OnboardingHeader, OnboardingFooter, ExamplePrompts } from "./onboarding";
import { LockIcon, Icon } from "../icons/icons";
import ConsentToggles from "./onboarding/ConsentToggles";
import { uiText } from "../../../src/utils/uiText";

/**
 * Free onboarding flow - single screen experience
 * 
 * Features:
 * - Welcome message and privacy notice
 * - Example prompts to show what users can do
 * - Terms agreement and consent toggles
 * - Authorizes free access (embedding indexing happens automatically after)
 */
const FreeOnboardingPage: React.FC = () => {
    // Profile state
    const profileWithPlan = useAtomValue(profileWithPlanAtom);
    const user = useAtomValue(userAtom);

    // Local state
    const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);
    const [consentToShare, setConsentToShare] = useState<boolean>(
        profileWithPlan?.consent_to_share || false
    );
    const [emailNotifications, setEmailNotifications] = useState<boolean>(
        profileWithPlan?.email_notifications || false
    );
    const [isAuthorizing, setIsAuthorizing] = useState(false);

    const handleConsentChange = (checked: boolean) => {
        setConsentToShare(checked);
    };

    const handleEmailNotificationsChange = (checked: boolean) => {
        setEmailNotifications(checked);
    };

    const handleTermsChange = (checked: boolean) => {
        setAgreedToTerms(checked);
    };

    /**
     * Handle the "Get Started" button click
     * Authorizes free access and completes onboarding.
     * Note: Embedding indexing will be triggered automatically by the useEmbeddingIndex hook.
     * Note: Libraries are NOT sent to backend per privacy policy - Free users don't sync data.
     */
    const handleGetStarted = async () => {
        if (isAuthorizing || !profileWithPlan) return;

        setIsAuthorizing(true);

        try {
            logger(`FreeOnboardingPage: Authorizing free access (libraries not synced per privacy policy)`, 2);

            // Authorize free access
            await accountService.authorizeFreeAccess(
                consentToShare,
                emailNotifications
            );

            // Publish the authoritative profile before advancing.
            await Zotero.Beaver.account!.invalidateProfile();

            // Update user ID and email in prefs
            setPref("userId", user?.id ?? "");
            setPref("userEmail", user?.email ?? "");

            // Suppress the sign-in privacy notice if user signs out and back in
            setPref("onboardingSignInTextShown", true);

        } catch (error) {
            logger(`FreeOnboardingPage: Error during free authorization: ${error}`);
        } finally {
            setIsAuthorizing(false);
        }
    };

    const getHeaderMessage = () => {
        return (
            <div className="display-flex flex-col gap-2 py-2 mt-3">
                <div className="text-lg font-semibold">{uiText('Your AI research assistant in Zotero', '你在 Zotero 中的 AI 研究助手')}</div>
                <div>{uiText('Search across your library, read papers faster, compare findings, and discover relevant new research.', '在文献库中搜索、更快地阅读论文、比较研究发现，并发现相关的新研究。')}</div>
            </div>
        );
    };

    // Determine button state
    const buttonLabel = isAuthorizing ? uiText("Setting up...", "正在设置...") : uiText("Open Beaver", "打开 Beaver");
    const isButtonDisabled = isAuthorizing || !agreedToTerms;

    return (
        <div 
            id="onboarding-page"
            className="display-flex flex-col flex-1 min-h-0 min-w-0"
        >
            {/* Scrollable content area */}
            <div className="overflow-y-auto scrollbar flex-1 p-4 mr-1 display-flex flex-col">
                {/* Header */}
                <OnboardingHeader message={getHeaderMessage()}/>

                {/* Main content */}
                <div className="display-flex flex-col gap-4 flex-1">

                    {/* Spacer with example prompts */}
                    <div className="flex-1 display-flex flex-col mt-2">
                        <ExamplePrompts />
                    </div>

                    <div className="display-flex flex-row gap-3 items-start bg-quinary p-2 rounded-lg">
                        <Icon icon={LockIcon} className="mt-020 scale-11" />
                        {/* Privacy: We never store your library data. Metadata is processed temporarily server-side for local search only.
                        Chat history is saved to your account and is fully deletable. */}
                        <span>
                            {uiText('Privacy: We do not permanently store your Zotero library or PDF files. Some metadata and chat content are processed on our servers to power Beaver features. ', '隐私：我们不会永久保存你的 Zotero 文献库或 PDF 文件。部分元数据和对话内容会在我们的服务器上处理，以提供 Beaver 功能。')}
                            <a
                                className="text-link cursor-pointer ml-1"
                                href={process.env.WEBAPP_BASE_URL + '/docs/privacy'}
                                onClick={() => Zotero.launchURL(process.env.WEBAPP_BASE_URL + '/docs/privacy')}
                                target='_blank'
                                rel='noopener noreferrer'
                            >
                                {uiText('Learn more', '了解更多')}
                            </a>
                        </span>
                        {/* Limited metadata may be processed temporarily to power search.
                        Chat history is saved to your account and can be deleted at any time. */}
                    </div>

                    {/* Consent toggle */}
                    <ConsentToggles
                        agreedToTerms={agreedToTerms}
                        handleTermsChange={handleTermsChange}
                        disabled={isAuthorizing}
                        consentToShare={consentToShare}
                        handleConsentChange={handleConsentChange}
                        emailNotifications={emailNotifications}
                        handleEmailNotificationsChange={handleEmailNotificationsChange}
                    />
                </div>
            </div>

            {/* Footer */}
            <OnboardingFooter
                buttonLabel={buttonLabel}
                isLoading={isAuthorizing}
                disabled={isButtonDisabled}
                onButtonClick={handleGetStarted}
                showTerms={false}
            />
        </div>
    );
};

export default FreeOnboardingPage;
