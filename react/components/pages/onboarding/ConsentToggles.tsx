import React from 'react';
import EmailToggle from '../../preferences/EmailToggle';
import HelpImproveBeaverToggle from '../../preferences/HelpImproveBeaverToggle';
import PreferenceToggle from '../../preferences/PreferenceToggle';
import { uiText } from "../../../../src/utils/uiText";


interface ConsentTogglesProps {
    agreedToTerms: boolean;
    handleTermsChange: (checked: boolean) => void;
    disabled: boolean;
    consentToShare: boolean;
    handleConsentChange: (checked: boolean) => void;
    emailNotifications: boolean;
    handleEmailNotificationsChange: (checked: boolean) => void;
}

/**
 * Consent toggles component for onboarding page
 * Shows terms and privacy policy agreement, help improve beaver toggle, and email notifications toggle
 */
const ConsentToggles: React.FC<ConsentTogglesProps> = ({
    agreedToTerms,
    handleTermsChange,
    disabled,
    consentToShare,
    handleConsentChange,
    emailNotifications,
    handleEmailNotificationsChange
}) => {
    return (
        <div className="display-flex flex-col gap-4">
            <div className="h-1 border-top-quinary" />
            
            {/* Terms and Privacy Policy Agreement */}
            <PreferenceToggle
                checked={agreedToTerms}
                onChange={handleTermsChange}
                disabled={disabled}
                title={uiText("Terms and Privacy Policy", "服务条款与隐私政策")}
                subtitle={uiText("(required)", "（必选）")}
                className="font-medium"
                description={uiText(`I agree to the <a href="${process.env.WEBAPP_BASE_URL}/terms" target='_blank' rel='noopener noreferrer'>Terms of Service</a> and <a href="${process.env.WEBAPP_BASE_URL}/privacy-policy" target='_blank' rel='noopener noreferrer'>Privacy Policy</a>`, `我同意<a href="${process.env.WEBAPP_BASE_URL}/terms" target='_blank' rel='noopener noreferrer'>服务条款</a>和<a href="${process.env.WEBAPP_BASE_URL}/privacy-policy" target='_blank' rel='noopener noreferrer'>隐私政策</a>`)}
            />
            
            <HelpImproveBeaverToggle
                checked={consentToShare}
                onChange={handleConsentChange}
                disabled={disabled}
            />

            <EmailToggle
                checked={emailNotifications}
                onChange={handleEmailNotificationsChange}
                disabled={disabled}
            />
        </div>
    );
};

export default ConsentToggles;
