import { getContextWindow } from '../../runtime/windowRuntime';
import React, { useState, useEffect } from "react";
import { LinkIcon, ArrowRightIcon, Spinner, TickIcon, AlertIcon, Icon, InformationCircleIcon } from '../icons/icons';
import IconButton from "@beaver/agent-ui/primitives/IconButton";
import Button from "@beaver/agent-ui/primitives/Button";
import { useSetAtom, useAtomValue } from 'jotai';
import { chatService, ErrorType } from '@beaver/agent-core/transport/clients/chatService';
import { ProviderType } from '../../atoms/models';
import { logger } from "@beaver/agent-core/platform/logger";
import { validateSelectedModelAtom, isAppKeyModelAtom, selectedModelAtom, setApiKeyAtom } from '../../atoms/models';
import { addAPIKeyMessageAtom } from '../../utils/popupMessageUtils';
import { uiText } from "../../../src/utils/uiText";


interface ApiKeyInputProps {
    id: string;
    label: string;
    provider: ProviderType;
    linkUrl?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    savePref: (value: string) => void;
}


const ApiKeyInput: React.FC<ApiKeyInputProps> = ({
    id,
    label,
    provider,
    linkUrl,
    value,
    onChange,
    placeholder = uiText("Enter your API Key", "输入 API 密钥"),
    className = "",
    savePref
}) => {
    const [isVerifying, setIsVerifying] = useState(false);
    const [verificationStatus, setVerificationStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [streamingVerificationFailed, setStreamingVerificationFailed] = useState(false);
    const [verificationError, setVerificationError] = useState<ErrorType | null>(null);
    const [verificationMessage, setVerificationMessage] = useState<string | null>(null);
    const [currentValue, setCurrentValue] = useState(value);
    const validateSelectedModel = useSetAtom(validateSelectedModelAtom);
    const setApiKey = useSetAtom(setApiKeyAtom);
    const addAPIKeyMessage = useSetAtom(addAPIKeyMessageAtom);
    const isAppKeyModel = useAtomValue(isAppKeyModelAtom);
    const selectedModel = useAtomValue(selectedModelAtom);

    useEffect(() => {
        setCurrentValue(value);
        setVerificationStatus('idle');
        setVerificationError(null);
        setVerificationMessage(null);
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newValue = e.target.value;
        setCurrentValue(newValue);
        onChange(newValue);
        if (newValue === '') {
            savePref(newValue);
            setApiKey({ provider, value: newValue });
            validateSelectedModel();
        }
        if (verificationStatus !== 'idle') {
            setVerificationStatus('idle');
            setVerificationError(null);
            setVerificationMessage(null);
        }
    };

    const getProviderDisplayName = (provider: ProviderType): string => {
        switch (provider) {
            case 'google':
                return 'Google Gemini';
            case 'openai':
                return 'OpenAI';
            case 'anthropic':
                return 'Claude';
            default:
                return provider.charAt(0).toUpperCase() + provider.slice(1);
        }
    };

    const handleVerify = async () => {
        setIsVerifying(true);
        setVerificationStatus('idle');
        setVerificationError(null);
        setVerificationMessage(null);

        try {
            const result = await chatService.verifyApiKey(provider, currentValue);
            if (result.valid) {
                setVerificationStatus('success');
                savePref(currentValue);
                setApiKey({ provider, value: currentValue });
                logger(`API Key for ${provider} verified and saved.`);
                validateSelectedModel();
                
                const hasStreamingIssue = result.streaming_valid === false && 
                                         result.streaming_error_type === 'VerificationRequiredError';
                
                if (hasStreamingIssue) {
                    setStreamingVerificationFailed(true);
                } else {
                    setStreamingVerificationFailed(false);
                }

                // Add or update the combined API key message
                addAPIKeyMessage({
                    provider,
                    providerDisplayName: getProviderDisplayName(provider),
                    hasStreamingIssue: hasStreamingIssue,
                    currentModelUsesAppKey: isAppKeyModel,
                    currentModelName: selectedModel?.name
                });
            } else {
                setVerificationStatus('error');
                setVerificationError(result.error_type || 'UnexpectedError');
                setVerificationMessage(result.message ?? null);
                console.error(`API Key verification failed for ${provider}: ${result.error_type}`);
            }
        } catch (error) {
            console.error("Error during API key verification:", error);
            setVerificationStatus('error');
            setVerificationError('UnexpectedError');
            setVerificationMessage(null);
        } finally {
            setIsVerifying(false);
        }
    };

    const getButtonContent = () => {
        if (isVerifying) {
            return { text: uiText('Confirm', '确认'), icon: Spinner };
        }
        switch (verificationStatus) {
            case 'success':
                return { text: uiText('Confirmed', '已确认'), icon: TickIcon };
            case 'error':
                // let errorText = 'Verification Failed';
                // if (verificationError === 'AuthenticationError') errorText = 'Invalid Key';
                // else if (verificationError === 'RateLimitError') errorText = 'Rate Limited';
                // else if (verificationError === 'PermissionDeniedError') errorText = 'Permission Denied';
                // else if (verificationError === 'UnexpectedError') errorText = 'Verification Failed';
                return { text: uiText("Failed", "失败"), icon: AlertIcon };
            case 'idle':
            default:
                return { text: uiText('Confirm', '确认'), icon: ArrowRightIcon };
        }
    };

    const { text: buttonText, icon: buttonIcon } = getButtonContent();
    const inputBorderColor = verificationStatus === 'error' ? 'border-error' : 'border-quinary';
    // const buttonVariant = verificationStatus === 'error' ? 'danger' : 'outline';
    const buttonVariant = 'outline';

    return (
        <div className={`display-flex flex-col items-start gap-1 mt-1 mb-1 ${className}`}>
            <div className="display-flex flex-row items-start gap-1 flex-1 w-full">
                <label htmlFor={id} className="text-base font-semibold font-color-primary">{label}</label>
                {linkUrl && (
                    <IconButton
                        variant="ghost-secondary"
                        icon={LinkIcon}
                        onClick={() => getContextWindow()?.ZoteroPane.loadURI(linkUrl)}
                        className="scale-11 p-0"
                        ariaLabel={uiText("Read more", "了解更多")}
                    />
                )}
            </div>
            <div className="display-flex flex-col gap-2 mt-1 mb-1 flex-1 w-full">
                <div className="display-flex flex-row items-start gap-2 flex-1 w-full">
                    <input
                        id={id}
                        type="password"
                        value={currentValue}
                        onChange={handleChange}
                        placeholder={placeholder}
                        className={`flex-1 p-1 m-0 preference-input text-sm ${inputBorderColor}`}
                        aria-invalid={verificationStatus === 'error'}
                    />
                    <Button
                        variant={buttonVariant}
                        style={{ padding: "3px 6px" }}
                        rightIcon={buttonIcon}
                        onClick={handleVerify}
                        disabled={isVerifying || !currentValue}
                    >
                        {buttonText}
                    </Button>
                </div>
                {provider.toLowerCase() === 'google' && (
                    <div className="text-sm font-color-secondary display-flex flex-row items-start gap-1">
                        <Icon icon={InformationCircleIcon} className="scale-90 mt-015 font-color-secondary" />
                        {uiText("Free Gemini API keys will fail due to severe rate limits. Use a paid key for reliable performance.", "免费 Gemini API 密钥会因严格限流而失败。请使用付费密钥以获得可靠性能。")}
                    </div>
                )}
                {provider.toLowerCase() === 'anthropic' && (
                    <div className="text-sm font-color-secondary display-flex flex-row items-start gap-1">
                        <Icon icon={InformationCircleIcon} className="scale-90 mt-015 font-color-secondary" />
                        {uiText("Anthropic API keys require Tier 2 for reliable performance.", "Anthropic API 密钥需要达到 Tier 2 才能获得可靠性能。")}{' '}
                        <a
                            href="https://platform.claude.com/docs/en/api/rate-limits#rate-limits"
                            onClick={() => getContextWindow()?.ZoteroPane.loadURI("https://platform.claude.com/docs/en/api/rate-limits#rate-limits")}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-color-link underline"
                        >
                            {uiText("Learn more", "了解更多")}
                        </a>
                    </div>
                )}
                {verificationStatus === 'error' && verificationMessage && (
                    <div className="text-sm font-color-error" role="alert">
                        {verificationMessage}
                    </div>
                )}
                {streamingVerificationFailed && (
                    <div className="display-flex flex-row items-start gap-2 flex-1 w-full">
                        <Icon icon={AlertIcon} className="scale-10 mt-010 font-color-secondary" />
                        <div className="text-sm font-color-secondary">
                            {uiText("OpenAI requires verification to use this API key in Beaver. Please go to", "OpenAI 要求完成验证后才能在此处的 Beaver 中使用该 API 密钥。请前往")}{' '}
                            <a
                                href="https://platform.openai.com/settings/organization/general"
                                onClick={() => getContextWindow()?.ZoteroPane.loadURI("https://platform.openai.com/settings/organization/general")}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-color-link underline"
                            >
                                {uiText("OpenAI Organization Settings", "OpenAI 组织设置")}
                            </a>{' '}
                            {uiText("and click on", "并点击")} <strong>{uiText("Verify Organization", "验证组织")}</strong>{uiText(".", "。")}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ApiKeyInput;