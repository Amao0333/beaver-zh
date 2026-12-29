import React, { useState, useCallback, useRef } from "react";
import Button from "@beaver/agent-ui/primitives/Button";
import {SettingsGroup, SectionLabel, DocLink, ExternalLink, SectionDescription, INTELLIGENCE_INDEX_URL} from "./components/SettingsElements";
import ApiKeyInput from "./ApiKeyInput";
import CustomProviderCard from "./CustomProviderCard";
import PlusToolsSection from "./PlusToolsSection";
import PlusSignIcon from "@beaver/agent-ui/icons/PlusSignIcon";
import { Icon, AlertIcon } from "../icons/icons";
import { getPref } from "../../../src/utils/prefs";
import { handlePrefSave } from "./utils";
import { refreshCustomModelsAtom } from "../../atoms/models";
import { activePreferencePageTabAtom } from "../../atoms/ui";
import {
    CustomChatModel,
    getCustomChatModelsForEditing,
    saveCustomChatModelsToPreferences,
    OPENROUTER_API_BASE,
} from "../../types/settings";
import { useSetAtom } from "jotai";
import { uiText } from "../../../src/utils/uiText";

/** Editor entry: a custom model plus a stable key for React list rendering. */
interface CustomProviderEntry {
    _id: string;
    model: CustomChatModel;
}

const createProviderId = (): string => crypto.randomUUID();

// New providers default to OpenRouter's endpoint, the most common custom setup.
const emptyCustomModel = (): CustomChatModel => ({
    name: '',
    snapshot: '',
    api_base: OPENROUTER_API_BASE,
    format: 'openai',
    api_key: '',
    supports_vision: false,
});

const ApiKeysSection: React.FC = () => {
    const refreshCustomModels = useSetAtom(refreshCustomModelsAtom);
    const setActiveTab = useSetAtom(activePreferencePageTabAtom);

    // --- Atoms: API Keys ---
    const [geminiKey, setGeminiKey] = useState(() => getPref('googleGenerativeAiApiKey'));
    const [openaiKey, setOpenaiKey] = useState(() => getPref('openAiApiKey'));
    const [anthropicKey, setAnthropicKey] = useState(() => getPref('anthropicApiKey'));

    // --- State: Custom Providers ---
    const [customProviders, setCustomProviders] = useState<CustomProviderEntry[]>(() =>
        getCustomChatModelsForEditing().map((model) => ({ _id: createProviderId(), model }))
    );
    // Only one provider card is expanded at a time.
    const [expandedProviderId, setExpandedProviderId] = useState<string | null>(null);
    // The newly added provider whose Name field should receive focus on mount.
    const [autoFocusProviderId, setAutoFocusProviderId] = useState<string | null>(null);

    // Latest list, so handlers can derive the next one without a state updater.
    // Updaters may run during render, and the preference write below notifies
    // observers that set state in other components.
    const customProvidersRef = useRef(customProviders);

    // Apply a change to the providers list, persist it to preferences and
    // refresh the live model selector.
    const updateProviders = useCallback((change: (prev: CustomProviderEntry[]) => CustomProviderEntry[]) => {
        const prev = customProvidersRef.current;
        const next = change(prev);
        if (next === prev) return;
        customProvidersRef.current = next;
        setCustomProviders(next);
        saveCustomChatModelsToPreferences(next.map((e) => e.model));
        refreshCustomModels();
    }, [refreshCustomModels]);

    const handleAddProvider = useCallback(() => {
        const id = createProviderId();
        // Add new providers to the top of the list so they're immediately visible.
        updateProviders((prev) => [{ _id: id, model: emptyCustomModel() }, ...prev]);
        setExpandedProviderId(id);
        setAutoFocusProviderId(id);
    }, [updateProviders]);

    const handleProviderChange = useCallback((id: string, model: CustomChatModel) => {
        updateProviders((prev) => prev.map((e) => (e._id === id ? { ...e, model } : e)));
    }, [updateProviders]);

    const handleRemoveProvider = useCallback((id: string) => {
        updateProviders((prev) => prev.filter((e) => e._id !== id));
        setExpandedProviderId((current) => (current === id ? null : current));
    }, [updateProviders]);

    // Insert a copy named "{name} (copy)" directly below the source and expand it.
    const handleDuplicateProvider = useCallback((id: string) => {
        const copyId = createProviderId();
        updateProviders((prev) => {
            const index = prev.findIndex((e) => e._id === id);
            if (index === -1) return prev;
            const source = prev[index].model;
            const copy: CustomChatModel = {
                ...source,
                name: `${source.name?.trim() || uiText('Untitled provider', '未命名提供商')} ${uiText('(copy)', '（副本）')}`,
            };
            const next = [...prev];
            next.splice(index + 1, 0, { _id: copyId, model: copy });
            return next;
        });
        setExpandedProviderId(copyId);
    }, [updateProviders]);

    const handleToggleExpand = useCallback((id: string) => {
        setExpandedProviderId((current) => (current === id ? null : id));
    }, []);

    return (
        <>
            <SectionDescription>
                {uiText("Connect your own API keys (see our", "连接你自己的 API 密钥（请参阅我们的")} <DocLink path="api-key">{uiText("guide", "指南")}</DocLink>{uiText("),", "），")}
                {uiText("or add a", "或添加一个")} <DocLink path="custom-models">{uiText("custom endpoint", "自定义端点")}</DocLink>{uiText(". Free and new paid keys (Tier 1) keys often hit rate limits. A key with higher rate limits works best (Tier 2+).", "。免费密钥和新的付费密钥（Tier 1）经常触发限流。速率限制更高的密钥（Tier 2+）效果最佳。")}
                <DocLink path="api-key#why-beaver-needs-more-from-your-api-key"> {uiText("Why?", "为什么？")}</DocLink>
            </SectionDescription>

            {/* API Keys */}
            <SettingsGroup className="bg-senary">
                <div style={{ padding: '8px 12px' }}>
                    <ApiKeyInput
                        id="gemini-key"
                        label={uiText("Google API Key", "Google API 密钥")}
                        provider="google"
                        value={geminiKey}
                        onChange={setGeminiKey}
                        savePref={(newValue) => handlePrefSave('googleGenerativeAiApiKey', newValue)}
                        placeholder={uiText("Enter your Google AI Studio API Key", "输入你的 Google AI Studio API 密钥")}
                        linkUrl="https://aistudio.google.com/app/apikey"
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <ApiKeyInput
                        id="openai-key"
                        label={uiText("OpenAI API Key", "OpenAI API 密钥")}
                        provider="openai"
                        value={openaiKey}
                        onChange={setOpenaiKey}
                        savePref={(newValue) => handlePrefSave('openAiApiKey', newValue)}
                        placeholder={uiText("Enter your OpenAI API Key", "输入你的 OpenAI API 密钥")}
                        linkUrl="https://platform.openai.com/api-keys"
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <ApiKeyInput
                        id="anthropic-key"
                        label={uiText("Anthropic API Key", "Anthropic API 密钥")}
                        provider="anthropic"
                        value={anthropicKey}
                        onChange={setAnthropicKey}
                        savePref={(newValue) => handlePrefSave('anthropicApiKey', newValue)}
                        placeholder={uiText("Enter your Anthropic API Key", "输入你的 Anthropic API 密钥")}
                        linkUrl="https://console.anthropic.com/settings/keys"
                    />
                </div>
            </SettingsGroup>

            <PlusToolsSection />

            <div className="display-flex flex-row items-center gap-2 text-base font-color-secondary mb-2">
                <span className="flex-1">{uiText(
                    'Import SKILL.md in Actions. Choose your API model, then type / in chat to select the Skill.',
                    '可在快捷操作中导入 SKILL.md。切换到自己的 API 模型后，在对话框输入 / 即可选择 Skill。',
                )}</span>
                <Button variant="outline" onClick={() => setActiveTab('actions')}>
                    {uiText('Go to Actions', '前往快捷操作')}
                </Button>
            </div>

            {/* Custom Providers */}
            <div>
                <div className="display-flex flex-row items-end justify-between">
                    <SectionLabel>{uiText("Custom Providers", "自定义提供商")}</SectionLabel>
                    <Button
                        variant="outline"
                        icon={PlusSignIcon}
                        className="text-base mb-15"
                        onClick={handleAddProvider}
                        style={{ padding: '4px 6px' }}
                    >
                        {uiText("Add Provider", "添加提供商")}
                    </Button>
                </div>

                <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                    {uiText("OpenRouter, OpenAI-compatible proxies, or self-hosted HTTPS endpoints.", "OpenRouter、OpenAI 兼容代理或自托管 HTTPS 端点。")}
                    {uiText("Requests are routed through Beaver's server. Each endpoint must be reachable from the public internet over HTTPS.", "请求会通过 Beaver 的服务器路由。每个端点都必须能够从公网通过 HTTPS 访问。")}
                    {' '}<DocLink path="custom-models">{uiText("Learn more", "了解更多")}</DocLink>
                </div>

                <div
                    className="display-flex flex-row items-start gap-2 rounded-md px-2 py-15 text-base mb-2"
                    style={{ border: '1px solid var(--tag-orange-tertiary)', background: 'var(--tag-orange-quinary)' }}
                >
                    <Icon icon={AlertIcon} className="flex-shrink-0 mt-020 stroke-width-2" style={{ color: 'var(--tag-orange-secondary)' }} />
                    <span style={{ color: 'var(--tag-orange)' }} >
                        <span className="font-medium">{uiText("Choose a capable model.", "选择能力足够的模型。")}</span>
                        {' '}{uiText("Beaver plans, calls tools, and reads long documents. Small or older models often produce poor results. Pick a model scoring at least", "Beaver 需要规划、调用工具并阅读长文档。小型或较旧的模型往往表现不佳。建议选择评分至少为")} <span className="font-medium">26</span> {uiText("on the", "分的模型。评分标准见")}{' '}
                        <ExternalLink href={INTELLIGENCE_INDEX_URL}>{uiText("Artificial Analysis Intelligence Index", "Artificial Analysis 智能指数")}</ExternalLink>{uiText(".", "。")}
                        {' '}{uiText("We recommend a score of", "为了获得最佳体验，我们推荐分数达到")} <span className="font-medium">35</span> {uiText("or higher for the best experience.", "或更高。")}
                    </span>
                </div>

                {customProviders.length > 0 ? (
                    <div className="display-flex flex-col" style={{ gap: '4px' }}>
                        {customProviders.map((entry) => (
                            <CustomProviderCard
                                key={entry._id}
                                model={entry.model}
                                onChange={(model) => handleProviderChange(entry._id, model)}
                                onRemove={() => handleRemoveProvider(entry._id)}
                                onDuplicate={() => handleDuplicateProvider(entry._id)}
                                isExpanded={entry._id === expandedProviderId}
                                onToggleExpand={() => handleToggleExpand(entry._id)}
                                autoFocusName={entry._id === autoFocusProviderId}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-base font-color-tertiary" style={{ paddingLeft: '2px' }}>
                        {uiText("Click", "点击")} <span className="font-semibold" onClick={handleAddProvider}>{uiText("Add Provider", "添加提供商")}</span> {uiText("to add custom endpoints", "以添加自定义端点")}
                    </div>
                )}
            </div>

        </>
    );
};

export default ApiKeysSection;
