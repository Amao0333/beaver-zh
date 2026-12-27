import React, { useState, useCallback, useMemo, useRef, useEffect } from "react";
import Button from "@beaver/agent-ui/primitives/Button";
import CopyButton from "../ui/buttons/CopyButton";
import MenuButton from "@beaver/agent-ui/primitives/MenuButton";
import Spinner from "@beaver/agent-ui/icons/Spinner";
import { MenuItem } from "@beaver/agent-ui/primitives/ContextMenu";
import {
    Icon,
    ArrowDownIcon,
    TickIcon,
    AlertIcon,
    DeleteIcon,
    CopyIcon,
    RockIcon,
    TissuePaperIcon,
    ScissorIcon,
} from "../icons/icons";
import {
    CUSTOM_MODEL_FORMAT_LABELS,
    CustomChatModel,
    CustomModelFormat,
    customEndpointFormatHint,
    isOpenRouterApiBase,
    normalizeCustomModelFormat,
    validateCustomProviderApiBase,
} from "../../types/settings";
import { DocLink, ExternalLink, INTELLIGENCE_INDEX_URL } from "./components/SettingsElements";
import { uiText } from "../../../src/utils/uiText";
import {
    chatService,
    RockPaperScissorsMove,
    RockPaperScissorsTestResult,
} from "@beaver/agent-core/transport/clients/chatService";

// Keep the transport errors intact; translate only known validation messages at display time.
const endpointHints: Record<string, string> = {
    "This URL points to the Responses API. To use it, set Format to 'OpenAI Responses'.": "该地址指向 Responses API，请将格式设为“OpenAI Responses”。",
    "This URL points to the Chat Completions API. To use it, set Format to 'OpenAI Chat Completions'.": "该地址指向 Chat Completions API，请将格式设为“OpenAI Chat Completions”。",
    "An endpoint URL is required for custom providers.": "必须填写自定义提供商的端点地址。",
    "Enter a valid URL, for example https://api.example.com/v1.": "请输入有效网址，例如 https://api.example.com/v1。",
    "The endpoint must use HTTPS. Plain HTTP endpoints are blocked.": "端点必须使用 HTTPS，不支持明文 HTTP。",
    "The endpoint cannot point to localhost. It must be reachable from the public internet.": "端点不能指向 localhost，必须能从公网访问。",
    "The endpoint cannot use a private, internal, or reserved IP address. It must be reachable from the public internet.": "端点不能使用私有、内部或保留 IP 地址，必须能从公网访问。",
};

function endpointHint(message: string): string {
    return uiText(message, endpointHints[message] ?? message);
}

interface CustomProviderCardProps {
    model: CustomChatModel;
    onChange: (updated: CustomChatModel) => void;
    onRemove: () => void;
    onDuplicate: () => void;
    isExpanded: boolean;
    onToggleExpand: () => void;
    /** Focus the Name field once on mount (used for newly added providers). */
    autoFocusName?: boolean;
}

type TestStatus = 'idle' | 'loading' | 'success' | 'error';

const MOVES: RockPaperScissorsMove[] = ['rock', 'paper', 'scissors'];

const MOVE_ICONS: Record<RockPaperScissorsMove, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
    rock: RockIcon,
    paper: TissuePaperIcon,
    scissors: ScissorIcon,
};

const MOVE_LABELS: Record<RockPaperScissorsMove, string> = {
    rock: uiText('Rock', '石头'),
    paper: uiText('Paper', '布'),
    scissors: uiText('Scissors', '剪刀'),
};

const outcomeText = (result: RockPaperScissorsTestResult): string => {
    switch (result.result) {
        case 'user': return uiText('You win!', '你赢了！');
        case 'agent': return uiText('The model wins.', '模型赢了。');
        case 'tie': return uiText("It's a tie.", '平局。');
        default: return '';
    }
};

const CustomProviderCard: React.FC<CustomProviderCardProps> = ({
    model,
    onChange,
    onRemove,
    onDuplicate,
    isExpanded,
    onToggleExpand,
    autoFocusName = false,
}) => {
    const [testStatus, setTestStatus] = useState<TestStatus>('idle');
    const [testResult, setTestResult] = useState<RockPaperScissorsTestResult | null>(null);
    const [testError, setTestError] = useState<string | null>(null);
    const [contextWindowText, setContextWindowText] = useState<string>(
        model.context_window != null ? String(model.context_window) : ''
    );
    const nameInputRef = useRef<HTMLInputElement>(null);

    // Focus the Name field when a newly added provider mounts in its expanded state.
    useEffect(() => {
        if (autoFocusName) {
            nameInputRef.current?.focus();
        }
    }, [autoFocusName]);

    // --- Field updates (controlled by parent) ---
    const update = useCallback((patch: Partial<CustomChatModel>) => {
        onChange({ ...model, ...patch });
    }, [model, onChange]);

    // Context window is free text so it can be cleared/typed; only digits are valid.
    const contextWindowError = contextWindowText.trim() !== '' && !/^\d+$/.test(contextWindowText.trim());
    const handleContextWindowChange = useCallback((raw: string) => {
        setContextWindowText(raw);
        const trimmed = raw.trim();
        if (trimmed === '') {
            update({ context_window: undefined });
        } else if (/^\d+$/.test(trimmed)) {
            update({ context_window: parseInt(trimmed, 10) });
        } else {
            // Invalid input: keep the text visible for correction, but don't persist a bad value.
            update({ context_window: undefined });
        }
    }, [update]);

    // --- Validation (mirrors the backend security checks) ---
    const apiBaseValidation = useMemo(() => validateCustomProviderApiBase(model.api_base), [model.api_base]);
    const format = normalizeCustomModelFormat(model.format);
    const formatHint = apiBaseValidation.valid ? customEndpointFormatHint(model.api_base, format) : null;
    const isOpenRouter = isOpenRouterApiBase(model.api_base);
    const hasName = !!model.name?.trim();
    const hasSnapshot = !!model.snapshot?.trim();
    const hasApiKey = !!model.api_key?.trim();
    const isComplete = hasName && hasSnapshot && hasApiKey && apiBaseValidation.valid;

    // --- Test endpoint ---
    const runTest = useCallback(async (userMove: RockPaperScissorsMove) => {
        setTestStatus('loading');
        setTestResult(null);
        setTestError(null);
        try {
            const result = await chatService.testCustomProviderRockPaperScissors(
                {
                    api_base: model.api_base?.trim() || undefined,
                    format,
                    api_key: model.api_key?.trim() ?? '',
                    name: model.name?.trim() ?? '',
                    snapshot: model.snapshot?.trim() ?? '',
                    context_window: model.context_window,
                    supports_vision: model.supports_vision,
                },
                userMove,
            );
            setTestResult(result);
            if (result.provider_works) {
                setTestStatus('success');
            } else {
                setTestStatus('error');
                setTestError(result.error_message || uiText('The provider test failed.', '提供商测试失败。'));
            }
        } catch (error) {
            setTestStatus('error');
            setTestError(error instanceof Error ? error.message : uiText('The provider test failed.', '提供商测试失败。'));
        }
    }, [model, format]);

    const testMenuItems: MenuItem[] = useMemo(() => [
        { label: '', isDivider: true, onClick: () => {} },
        ...MOVES.map((move) => ({
            label: MOVE_LABELS[move],
            icon: MOVE_ICONS[move],
            onClick: () => runTest(move),
            disabled: !isComplete || testStatus === 'loading',
        })),
    ], [runTest, isComplete, testStatus]);

    const testMenuHeader = (
        <div className="display-flex flex-col gap-05 px-2 py-1 font-color-secondary text-base">
            <span className="font-semibold">{uiText("Rock Paper Scissors", "石头剪刀布")}</span>
            <span>{uiText("Pick a move to test the endpoint", "选择一个动作来测试端点")}</span>
        </div>
    );

    const testButtonCustomContent = (
        <span className="display-flex flex-row items-center gap-2">
            {testStatus === 'loading' ? <Spinner /> : testStatus === 'success' ? (
                <Icon icon={TickIcon} className="font-color-green" />
            ) : null}
            <span>{uiText("Test Endpoint", "测试端点")}</span>
            <Icon icon={ArrowDownIcon} />
        </span>
    );

    const formatMenuItems: MenuItem[] = (['openai', 'openai_responses', 'anthropic'] as CustomModelFormat[]).map(
        (value) => ({ label: CUSTOM_MODEL_FORMAT_LABELS[value], onClick: () => update({ format: value }) }),
    );

    // --- Collapsed view ---
    if (!isExpanded) {
        return (
            <div
                className="action-card display-flex flex-row items-center gap-3"
                onClick={onToggleExpand}
            >
                <div className="display-flex flex-col flex-1 min-w-0" style={{ gap: '3px' }}>
                    <div className="display-flex flex-row items-center gap-3">
                        <div className="font-color-primary text-base font-medium">
                            {model.name?.trim() || <span className="font-color-tertiary">{uiText("Untitled provider", "未命名提供商")}</span>}
                        </div>
                        {model.snapshot?.trim() && (
                            <div className="font-color-secondary text-base action-card-preview">
                                {model.snapshot}
                            </div>
                        )}
                        {!isComplete && (
                            <span
                                className="scale-90 px-15 py-05 text-sm rounded-md"
                                style={{ color: 'var(--tag-orange-secondary)', border: '1px solid var(--tag-orange-tertiary)', background: 'var(--tag-orange-quinary)' }}
                            >
                                {uiText("Incomplete", "未完成")}
                            </span>
                        )}
                    </div>
                </div>
                <Icon icon={ArrowDownIcon} className="font-color-tertiary flex-shrink-0" />
            </div>
        );
    }

    // --- Expanded view ---
    return (
        // Reuses `.action-card-editing` only to drop the pointer cursor / hover
        // background; that class zeroes padding for ActionCard's full-width header
        // layout, so restore card padding inline (this card has no header/body).
        <div className="action-card action-card-editing" style={{ padding: '10px 12px' }}>
            <div className="display-flex flex-col" style={{ gap: '14px' }}>
                {/* Name */}
                <label className="display-flex flex-col">
                    <span className="text-sm font-color-secondary">{uiText("Name", "名称")}</span>
                    <input
                        ref={nameInputRef}
                        type="text"
                        value={model.name}
                        onChange={(e) => update({ name: e.target.value })}
                        placeholder={uiText("My Custom Model", "我的自定义模型")}
                        aria-label={uiText("Provider name", "提供商名称")}
                        className="chat-input text-base font-color-primary"
                    />
                </label>

                {/* Snapshot */}
                <label className="display-flex flex-col">
                    <span className="text-sm font-color-secondary">{uiText("Model (snapshot)", "模型（快照）")}</span>
                    <input
                        type="text"
                        value={model.snapshot}
                        onChange={(e) => update({ snapshot: e.target.value })}
                        placeholder={uiText("openai/gpt-4o or claude-3-5-sonnet-20241022", "openai/gpt-4o 或 claude-3-5-sonnet-20241022")}
                        aria-label={uiText("Model snapshot", "模型快照")}
                        className="chat-input text-base font-color-primary"
                    />
                    <span className="text-sm font-color-tertiary">
                        {uiText("Small or older models struggle with Beaver's tools. Aim for", "小型或较旧的模型难以使用 Beaver 的工具。建议在")}{' '}
                        <ExternalLink href={INTELLIGENCE_INDEX_URL}>{uiText("Intelligence Index", "智能指数")}</ExternalLink>{uiText(" 上达到 26 分以上，35 分以上可获得良好体验。", "上达到 26 分以上，35 分以上可获得良好体验。")}
                    </span>
                </label>

                {/* API base */}
                <label className="display-flex flex-col">
                    <span className="text-sm font-color-secondary">{uiText("Endpoint URL (api_base)", "端点 URL（api_base）")}</span>
                    <input
                        type="text"
                        value={model.api_base ?? ''}
                        onChange={(e) => update({ api_base: e.target.value })}
                        placeholder="https://openrouter.ai/api/v1"
                        aria-label={uiText("Endpoint URL", "端点 URL")}
                        className="chat-input text-base font-color-primary"
                    />
                    {model.api_base?.trim() && !apiBaseValidation.valid && (
                        <span className="display-flex flex-row items-start text-sm font-color-error">
                            <Icon icon={AlertIcon} className="flex-shrink-0 mt-020 mr-1" />
                            <span>
                                {apiBaseValidation.error && endpointHint(apiBaseValidation.error)}{' '}
                                <DocLink path="custom-models">{uiText("Network requirements", "网络要求")}</DocLink>
                            </span>
                        </span>
                    )}
                    {formatHint && (
                        <span className="display-flex flex-row items-start text-sm" style={{ color: 'var(--tag-orange-secondary)' }}>
                            <Icon icon={AlertIcon} className="flex-shrink-0 mt-020 mr-1" />
                            <span>{endpointHint(formatHint)}</span>
                        </span>
                    )}
                </label>

                {/* Format + Context window row */}
                <div className="display-flex flex-col gap-1">
                    <div className="display-flex flex-row gap-4">
                        {/* Not a <label>: the menu renders inside this wrapper, and a label
                            forwards clicks on its menu items to the button, reopening the menu. */}
                        <div className="display-flex flex-col items-start">
                            <span className="text-sm font-color-secondary">{uiText("Format", "格式")}</span>
                            <MenuButton
                                menuItems={formatMenuItems}
                                buttonLabel={CUSTOM_MODEL_FORMAT_LABELS[format]}
                                variant="outline"
                                rightIcon={ArrowDownIcon}
                                width="210px"
                                className="text-base"
                                ariaLabel={uiText("API format", "API 格式")}
                                disabled={isOpenRouter}
                            />
                        </div>
                        <label className="display-flex flex-col flex-1">
                            <span className="text-sm font-color-secondary">{uiText("Context window", "上下文窗口")}</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={contextWindowText}
                                onChange={(e) => handleContextWindowChange(e.target.value)}
                                placeholder="128000"
                                aria-label={uiText("Context window", "上下文窗口")}
                                className="chat-input text-base font-color-primary"
                            />
                            {contextWindowError && (
                                <span className="text-sm" style={{ color: 'var(--tag-red-secondary)' }}>
                                    {uiText("Enter a number (e.g. 128000).", "请输入数字（例如 128000）。")}
                                </span>
                            )}
                        </label>
                    </div>
                    {isOpenRouter && (
                        <span className="text-sm font-color-tertiary">
                            {uiText("OpenRouter uses Beaver's built-in OpenRouter connection, so Format does not apply.", "OpenRouter 使用 Beaver 内置的 OpenRouter 连接，因此无需设置格式。")}
                        </span>
                    )}
                </div>

                {/* API key. The copy button is required: Gecko's built-in reveal button
                    unmasks a password input without changing its type, and clipboard
                    copy stays blocked for as long as the input is type="password". */}
                <label className="display-flex flex-col">
                    <span className="text-sm font-color-secondary">{uiText("API key", "API 密钥")}</span>
                    <div className="display-flex flex-row items-center gap-2">
                        <input
                            type="password"
                            value={model.api_key}
                            onChange={(e) => update({ api_key: e.target.value })}
                            placeholder="sk-..."
                            aria-label={uiText("API key", "API 密钥")}
                            className="chat-input text-base font-color-primary flex-1 min-w-0"
                        />
                        {hasApiKey && (
                            <CopyButton
                                content={model.api_key}
                                ariaLabel={uiText("Copy API key", "复制 API 密钥")}
                                title={uiText("Copy API key", "复制 API 密钥")}
                                className="scale-11 p-0 flex-shrink-0"
                            />
                        )}
                    </div>
                </label>

                {/* Supports vision */}
                <label className="display-flex flex-row items-center gap-1 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={!!model.supports_vision}
                        onChange={(e) => update({ supports_vision: e.target.checked })}
                        style={{ minWidth: 'auto' }}
                    />
                    <span className="text-base font-color-primary">{uiText("Supports vision (image input)", "支持视觉（图像输入）")}</span>
                </label>

                {/* Footer actions */}
                <div className="display-flex flex-row items-center justify-between mt-1">
                    <MenuButton
                        menuItems={testMenuItems}
                        header={testMenuHeader}
                        customContent={testButtonCustomContent}
                        variant="outline"
                        width="220px"
                        className="text-base"
                        style={{ padding: '4px 6px' }}
                        ariaLabel={uiText("Test endpoint", "测试端点")}
                        disabled={!isComplete && testStatus !== 'loading'}
                        tooltipContent={!isComplete ? uiText('Fill in all required fields to test the endpoint.', '请填写所有必填项后再测试端点。') : undefined}
                    />
                    <div className="display-flex flex-row items-center gap-3">
                        <Button
                            variant="outline"
                            icon={CopyIcon}
                            onClick={onDuplicate}
                            style={{ padding: '4px 6px' }}
                        >
                            {uiText("Duplicate", "复制")}
                        </Button>
                        <Button
                            variant="outline"
                            icon={DeleteIcon}
                            onClick={onRemove}
                            style={{ padding: '4px 6px' }}
                        >
                            {uiText("Delete", "删除")}
                        </Button>
                        <Button
                            variant="solid"
                            onClick={onToggleExpand}
                            style={{ padding: '4px 6px' }}
                        >
                            {uiText("Done", "完成")}
                        </Button>
                    </div>
                </div>

                {/* Test result (shown below the Test button) */}
                {testStatus === 'success' && testResult && (
                    <div
                        className="display-flex flex-col gap-1 rounded-md px-2 py-15 text-base"
                        style={{ border: '1px solid var(--tag-green-tertiary)', background: 'var(--tag-green-quinary)' }}
                    >
                        <div className="display-flex flex-row items-center gap-2 font-color-primary">
                            <Icon icon={TickIcon} className="font-color-green" />
                            <span className="font-medium">{uiText("Endpoint works", "端点可用")}</span>
                            {testResult.user_move && testResult.agent_move && (
                                <span className="display-flex flex-row items-center gap-1 font-color-secondary">
                                    <span title={`${uiText("You", "你")}: ${MOVE_LABELS[testResult.user_move]}`}>
                                        <Icon icon={MOVE_ICONS[testResult.user_move]} />
                                    </span>
                                    <span>{uiText("vs", "对战")}</span>
                                    <span title={`${uiText("Model", "模型")}: ${MOVE_LABELS[testResult.agent_move]}`}>
                                        <Icon icon={MOVE_ICONS[testResult.agent_move]} />
                                    </span>
                                    <span>· {outcomeText(testResult)}</span>
                                </span>
                            )}
                        </div>
                        {testResult.agent_message && (
                            <div className="font-color-secondary" style={{ fontStyle: 'italic' }}>
                                “{testResult.agent_message}”
                            </div>
                        )}
                    </div>
                )}
                {testStatus === 'error' && testError && (
                    <div
                        className="display-flex flex-row items-start gap-2 rounded-md px-2 py-15 text-sm"
                        style={{ border: '1px solid var(--tag-red-tertiary)', background: 'var(--tag-red-quinary)', color: 'var(--tag-red-secondary)' }}
                    >
                        <Icon icon={AlertIcon} className="flex-shrink-0 mt-020" />
                        <span>{testError}</span>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CustomProviderCard;
