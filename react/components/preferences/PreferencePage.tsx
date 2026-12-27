import { usePreference } from '../../hooks/usePreference';
import React, { useState, useCallback, useMemo } from "react";
import { useAtom, useAtomValue } from 'jotai';
import { logoutAtom, userAtom } from '../../atoms/auth';
import { getPref, setPref } from '../../../src/utils/prefs';
import { UserIcon, LogoutIcon, SettingsIcon, Icon, SearchIcon, LockIcon, KeyIcon, ZapIcon, ToolsIcon, DollarCircleIcon } from '../icons/icons';
import { useSetAtom } from 'jotai';
import { runStatusPopupEnabledAtom } from '../../atoms/runStatusPopup';
import { profileWithPlanAtom, creditPlanAtom, hasCreditPlanAtom } from "../../atoms/profile";
import { activePreferencePageTabAtom, PreferencePageTab } from "../../atoms/ui";
import { logger } from "@beaver/agent-core/platform/logger";
import { isDiffPreviewSupported } from "../../utils/noteEditorDiffPreview";
import { accountService } from "@beaver/agent-core/transport/clients/accountService";
import {SettingsGroup, SettingsRow, SectionLabel, PageHeader} from "./components/SettingsElements";
import ActionsPreferenceSection from "./ActionsPreferenceSection";
import BillingSection, { formatPlanName } from "./BillingSection";
import ApiKeysSection from "./ApiKeysSection";
import AdvancedSection from "./AdvancedSection";
import PermissionsSection from "./PermissionsSection";
import LibraryAccessList from "./LibraryAccessList";
import BackgroundProcessingSection from "./BackgroundProcessingSection";
import CloudFeaturesBanner from "./CloudFeaturesBanner";
import { normalizeUiLanguage, uiText } from '../../../src/utils/uiText';
import { autoAddReaderHighlightsAtom, chatLineSpacingAtom, CHAT_LINE_SPACING, readerExplainInCurrentChatAtom, type ChatLineSpacing } from '../../atoms/preferences';


const PreferencePage: React.FC = () => {
    const [user] = useAtom(userAtom);
    const [lineSpacing, setLineSpacing] = useAtom(chatLineSpacingAtom);
    const [uiLanguage, setUiLanguage] = usePreference(() => normalizeUiLanguage(getPref('uiLanguage')));
    const [autoAddHighlights, setAutoAddHighlights] = useAtom(autoAddReaderHighlightsAtom);
    const [explainInCurrentChat, setExplainInCurrentChat] = useAtom(readerExplainInCurrentChatAtom);
    const logout = useSetAtom(logoutAtom);

    // --- User profile ---
    const profileWithPlan = useAtomValue(profileWithPlanAtom);

    // --- State for Preferences ---
    const [citationFormat, setCitationFormat] = usePreference(() => getPref('citationFormat') === 'numeric');
    const [useTemporaryCitationAnnotations, setUseTemporaryCitationAnnotations] = usePreference(() => getPref('useTemporaryCitationAnnotations') === true);
    const [keyboardShortcut, setKeyboardShortcut] = usePreference(() => {
        const shortcut = getPref('keyboardShortcut');
        return /^[a-z]$/i.test(shortcut) ? shortcut.toUpperCase() : 'J';
    });
    const [addSelectedOnNewThread, setAddSelectedOnNewThread] = usePreference(() => getPref('addSelectedItemsOnNewThread'));
    const [addSelectedOnOpen, setAddSelectedOnOpen] = usePreference(() => getPref('addSelectedItemsOnOpen'));
    const [runStatusPopupEnabled, setRunStatusPopupEnabled] = useAtom(runStatusPopupEnabledAtom);
    const [addProvenanceNote, setAddProvenanceNote] = usePreference(() => getPref('addBeaverProvenanceNote'));
    const [focusResponseForScreenReaders, setFocusResponseForScreenReaders] = usePreference(() => getPref('focusResponseForScreenReaders'));
    const [showDiffPreview, setShowDiffPreview] = usePreference(() => getPref('showDiffPreviewInNoteEditor') !== false);
    const diffPreviewSupported = isDiffPreviewSupported();
    const [consentToShare, setConsentToShare] = useState(() => profileWithPlan?.consent_to_share || false);
    const [emailNotifications, setEmailNotifications] = useState(() => profileWithPlan?.email_notifications || false);
    const creditPlan = useAtomValue(creditPlanAtom);
    const hasCreditPlan = useAtomValue(hasCreditPlanAtom);
    const [activeTab, setActiveTab] = useAtom(activePreferencePageTabAtom);

    // Update local state when atom changes
    React.useEffect(() => {
        setConsentToShare(profileWithPlan?.consent_to_share || false);
        setEmailNotifications(profileWithPlan?.email_notifications || false);
    }, [profileWithPlan?.consent_to_share, profileWithPlan?.email_notifications]);
    
    const handleKeyboardShortcutChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
        const nextShortcut = event.target.value.toLowerCase();
        if (!/^[a-z]$/.test(nextShortcut)) {
            return;
        }
        setKeyboardShortcut(nextShortcut.toUpperCase());
        if (nextShortcut !== getPref('keyboardShortcut')) {
            setPref('keyboardShortcut', nextShortcut);
            logger(`Updated keyboard shortcut to ${nextShortcut.toUpperCase()}`);
        }
    }, []);

    // --- Consent Toggle Change Handler ---
    const handleConsentChange = useCallback(async (checked: boolean) => {
        const action = checked ? 'enable' : 'disable';
        try {
            logger(`User confirmed to ${action} consent to share. New value: ${checked}`);
            await Zotero.Beaver.account?.updatePreference('consent_to_share', checked);

            setConsentToShare(checked);
            logger('Successfully updated consent to share preference.');
        } catch (error) {
            logger(`Failed to update consent to share preference: ${error}`, 1);
            Zotero.logError(error as Error);
            // Revert the toggle on error
            setConsentToShare(!checked);
        }
    }, []);

    // --- Email Notifications Toggle Change Handler ---
    const handleEmailNotificationsChange = useCallback(async (checked: boolean) => {
        const action = checked ? 'enable' : 'disable';
        try {
            logger(`User confirmed to ${action} email notifications. New value: ${checked}`);
            await Zotero.Beaver.account?.updatePreference('email_notifications', checked);

            setEmailNotifications(checked);
            logger('Successfully updated email notifications preference.');
        } catch (error) {
            logger(`Failed to update email notifications preference: ${error}`, 1);
            Zotero.logError(error as Error);
            // Revert the toggle on error
            setEmailNotifications(!checked);
        }
    }, []);

    // --- Inline toggle handlers for card-based layout ---
    const handleCitationFormatToggle = useCallback(() => {
        const newChecked = !citationFormat;
        setPref("citationFormat", newChecked ? "numeric" : "author-year");
        setCitationFormat(newChecked);
    }, [citationFormat]);

    const handleTemporaryCitationAnnotationsToggle = useCallback(() => {
        const newValue = !useTemporaryCitationAnnotations;
        setPref("useTemporaryCitationAnnotations", newValue);
        setUseTemporaryCitationAnnotations(newValue);
    }, [useTemporaryCitationAnnotations]);

    const handleAddSelectedOnNewThreadToggle = useCallback(() => {
        const newValue = !addSelectedOnNewThread;
        setPref("addSelectedItemsOnNewThread", newValue);
        setAddSelectedOnNewThread(newValue);
    }, [addSelectedOnNewThread]);

    const handleAddSelectedOnOpenToggle = useCallback(() => {
        const newValue = !addSelectedOnOpen;
        setPref("addSelectedItemsOnOpen", newValue);
        setAddSelectedOnOpen(newValue);
    }, [addSelectedOnOpen]);

    const handleRunStatusPopupToggle = useCallback(() => {
        setRunStatusPopupEnabled(!runStatusPopupEnabled);
    }, [runStatusPopupEnabled, setRunStatusPopupEnabled]);

    const handleAddProvenanceNoteToggle = useCallback(() => {
        const newValue = !addProvenanceNote;
        setPref("addBeaverProvenanceNote", newValue);
        setAddProvenanceNote(newValue);
    }, [addProvenanceNote]);

    const handleFocusResponseForScreenReadersToggle = useCallback(() => {
        const newValue = !focusResponseForScreenReaders;
        setPref("focusResponseForScreenReaders", newValue);
        setFocusResponseForScreenReaders(newValue);
    }, [focusResponseForScreenReaders]);

    const handleShowDiffPreviewToggle = useCallback(() => {
        if (!diffPreviewSupported) return;
        const newValue = !showDiffPreview;
        setPref("showDiffPreviewInNoteEditor", newValue);
        setShowDiffPreview(newValue);
    }, [showDiffPreview, diffPreviewSupported]);

    const handleConsentToggle = useCallback(() => {
        handleConsentChange(!consentToShare);
    }, [consentToShare, handleConsentChange]);

    const handleEmailToggle = useCallback(() => {
        handleEmailNotificationsChange(!emailNotifications);
    }, [emailNotifications, handleEmailNotificationsChange]);

    const sidebarShortcutLabel = `${Zotero.isMac ? '⌘' : 'Ctrl'}+${keyboardShortcut}`;
    const windowShortcutLabel = `${Zotero.isMac ? '⌘⇧' : 'Ctrl+Shift'}+${keyboardShortcut}`;
    const quickPromptShortcutLabel = `${Zotero.isMac ? '⌘⌥' : 'Ctrl+Alt'}+${keyboardShortcut}`;
    type VisiblePreferencePageTab = Exclude<PreferencePageTab, 'account'>;
    interface PreferenceTabDefinition {
        id: VisiblePreferencePageTab;
        label: string;
        icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
        /** The page renders its own title row (e.g. to place buttons next to it). */
        ownsHeader?: boolean;
    }
    const tabs = useMemo<PreferenceTabDefinition[]>(() => [
        { id: 'general', label: uiText("General", "常规"), icon: SettingsIcon },
        { id: 'sync', label: uiText("Search & Files", "搜索与文件"), icon: SearchIcon },
        { id: 'permissions', label: uiText("Permissions", "权限"), icon: LockIcon },
        { id: 'billing', label: uiText("Plan & Usage", "套餐与用量"), icon: DollarCircleIcon },
        { id: 'models', label: uiText("API Keys", "API 密钥"), icon: KeyIcon },
        { id: 'actions', label: uiText("Actions", "快捷操作"), icon: ZapIcon, ownsHeader: true },
        { id: 'advanced', label: uiText("Advanced", "高级"), icon: ToolsIcon },
    ], []);
    const effectiveActiveTab: VisiblePreferencePageTab = activeTab === 'account' ? 'general' : activeTab;
    const activeTabDefinition = tabs.find((tab) => tab.id === effectiveActiveTab) ?? tabs[0];

    // The tab list is vertical: Up/Down move between tabs (wrapping), Home/End jump to the ends.
    const handleTabKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
        const navigationKeys = ['ArrowUp', 'ArrowDown', 'Home', 'End'];
        if (!navigationKeys.includes(event.key)) {
            return;
        }

        event.preventDefault();
        const currentIndex = tabs.findIndex((tab) => tab.id === effectiveActiveTab);
        const normalizedIndex = currentIndex >= 0 ? currentIndex : 0;
        const nextIndex = event.key === 'Home'
            ? 0
            : event.key === 'End'
                ? tabs.length - 1
                : event.key === 'ArrowUp'
                    ? (normalizedIndex - 1 + tabs.length) % tabs.length
                    : (normalizedIndex + 1) % tabs.length;
        const nextTab = tabs[nextIndex];
        setActiveTab(nextTab.id);
        event.currentTarget.ownerDocument
            .getElementById(`beaver-preferences-tab-${nextTab.id}`)
            ?.focus();
    }, [effectiveActiveTab, setActiveTab, tabs]);

    // Backward compatibility for existing entry points that still request "account".
    React.useEffect(() => {
        if (activeTab === 'account') {
            setActiveTab('general');
        }
    }, [activeTab, setActiveTab]);

    const planLabel = hasCreditPlan ? formatPlanName(creditPlan.plan ?? undefined) + uiText(" plan", " 套餐") : uiText("No active plan", "暂无有效套餐");
    const accountInitial = user?.email?.trim().charAt(0) || '?';

    return (
        <div
            id="beaver-preferences"
            className="flex-1 min-h-0 min-w-0 display-flex flex-row"
        >
            {/* ===== SIDEBAR: section tabs, account ===== */}
            <div className="beaver-prefs-sidebar display-flex flex-col flex-shrink-0 min-h-0 border-right-quinary">
                <div
                    role="tablist"
                    aria-label={uiText("Settings sections", "设置分类")}
                    aria-orientation="vertical"
                    className="display-flex flex-col gap-05 flex-1 min-h-0 overflow-y-auto scrollbar"
                    style={{ padding: '14px 10px 0' }}
                    onKeyDown={handleTabKeyDown}
                >
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            id={`beaver-preferences-tab-${tab.id}`}
                            role="tab"
                            aria-selected={tab.id === effectiveActiveTab}
                            aria-controls="beaver-preferences-panel"
                            tabIndex={tab.id === effectiveActiveTab ? 0 : -1}
                            className="beaver-prefs-nav-item"
                        >
                            <Icon icon={tab.icon} aria-hidden="true" focusable="false" />
                            <span className="truncate">{tab.label}</span>
                        </button>
                    ))}
                </div>

                {/* Sign out sits with the navigation, below the tabs, so the
                    account block underneath stays a single, quiet control. */}
                {user && (
                    <div style={{ padding: '8px 10px' }}>
                        <button
                            type="button"
                            className="beaver-prefs-nav-item"
                            onClick={logout}
                            title={uiText("End your current session", "退出当前账户")}
                        >
                            <Icon icon={LogoutIcon} aria-hidden="true" focusable="false" />
                            <span className="truncate">{uiText("Sign out", "退出登录")}</span>
                        </button>
                    </div>
                )}

                {/* Account stays visible whichever section is open; clicking it
                    opens the Plan & Usage page. */}
                <div className="display-flex flex-col border-top-quinary" style={{ padding: '10px 10px 10px' }}>
                    {user ? (
                        <button
                            type="button"
                            className="beaver-prefs-account"
                            onClick={() => setActiveTab('billing')}
                            title={uiText(`${user.email} — open Plan & Usage`, `${user.email} — 查看套餐与用量`)}
                            aria-label={uiText(`Account ${user.email}, ${planLabel}. Open Plan & Usage`, `账户 ${user.email}，${planLabel}。查看套餐与用量`)}
                        >
                            <div className="beaver-prefs-avatar" aria-hidden="true">{accountInitial}</div>
                            <div className="display-flex flex-col min-w-0" aria-hidden="true">
                                <div className="text-base font-color-primary font-medium truncate">
                                    {user.email}
                                </div>
                                <div className="text-sm font-color-secondary truncate">{planLabel}</div>
                            </div>
                        </button>
                    ) : (
                        <div className="display-flex flex-row items-center gap-2 min-w-0" style={{ padding: '6px 8px' }}>
                            <div className="beaver-prefs-avatar" aria-hidden="true">
                                <Icon icon={UserIcon} />
                            </div>
                            <div className="text-base font-color-secondary">{uiText("Not signed in", "未登录")}</div>
                        </div>
                    )}
                    <div className="beaver-prefs-legal display-flex flex-row items-center gap-1">
                        <button
                            type="button"
                            onClick={() => Zotero.launchURL(process.env.WEBAPP_BASE_URL + '/terms')}
                            className="text-link-muted text-xs"
                        >
                            {uiText("Terms of Service", "服务条款")}
                        </button>
                        <span className="font-color-tertiary text-xs" aria-hidden="true">·</span>
                        <button
                            type="button"
                            onClick={() => Zotero.launchURL(process.env.WEBAPP_BASE_URL + '/privacy-policy')}
                            className="text-link-muted text-xs"
                        >
                            {uiText("Privacy Policy", "隐私政策")}
                        </button>
                    </div>
                </div>
            </div>

            {/* ===== CONTENT: the selected section ===== */}
            <div className="beaver-prefs-content flex-1 min-h-0 min-w-0 overflow-y-auto scrollbar">
                <div
                    role="tabpanel"
                    id="beaver-preferences-panel"
                    aria-labelledby={`beaver-preferences-tab-${effectiveActiveTab}`}
                    className="beaver-prefs-page display-flex flex-col"
                >
                {!activeTabDefinition.ownsHeader && (
                    <PageHeader title={activeTabDefinition.label} />
                )}

                {/* ===== GENERAL TAB ===== */}
                {effectiveActiveTab === 'general' && (
                    <>
                        <SectionLabel>{uiText("Interface", "界面")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText("Interface language / 界面语言", "界面语言 / Interface language")}
                                description={uiText("Restart Zotero to apply. This does not change AI replies.", "重启 Zotero 后生效，不影响 AI 的回复语言。")}
                                control={
                                    <select
                                        id="beaver-ui-language"
                                        value={uiLanguage}
                                        className="py-1 px-2 border preference-input text-sm"
                                        onChange={event => {
                                            const next = normalizeUiLanguage(event.target.value);
                                            setPref('uiLanguage', next);
                                            setUiLanguage(next);
                                        }}
                                    >
                                        <option value="zh-CN">简体中文</option>
                                        <option value="en-US">English</option>
                                        <option value="auto">{uiText("Follow Zotero", "跟随 Zotero")}</option>
                                    </select>
                                }
                            />
                        </SettingsGroup>

                        <SectionLabel>{uiText("Reader", "阅读器")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText("Automatically quote selected text and highlights", "自动引用选中文字和高亮")}
                                description={uiText(
                                    "Add text selections, highlights and underlines to the chat. When off, you can still add them manually.",
                                    "选中文字、新建高亮或下划线时，自动加入对话。关闭后仍可手动添加，不影响 Zotero 批注。",
                                )}
                                onClick={() => setAutoAddHighlights(!autoAddHighlights)}
                                control={
                                    <input
                                        id="beaver-auto-add-reader-highlights"
                                        type="checkbox"
                                        checked={autoAddHighlights}
                                        onChange={event => setAutoAddHighlights(event.target.checked)}
                                        onClick={event => event.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                            <SettingsRow
                                hasBorder
                                title={uiText("Explain in the Current Chat", "「解释」不新建对话")}
                                description={uiText(
                                    "Send Explain to the conversation shown in the sidebar instead of starting a new chat. When the message box already holds an unsent draft, the passage is added there so you can send it together.",
                                    "点击「解释」时，把提问和所选内容发送到当前对话，而不是新建对话。若输入框已有未发送的内容，则只把引文加入输入框。",
                                )}
                                onClick={() => setExplainInCurrentChat(!explainInCurrentChat)}
                                control={
                                    <input
                                        id="beaver-reader-explain-in-current-chat"
                                        type="checkbox"
                                        checked={explainInCurrentChat}
                                        onChange={event => setExplainInCurrentChat(event.target.checked)}
                                        onClick={event => event.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                        </SettingsGroup>

                        <SectionLabel>{uiText("Sidebar", "侧边栏")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText("Keyboard Shortcut", "键盘快捷键")}
                                description={uiText(
                                    `Sidebar: ${sidebarShortcutLabel} · Window: ${windowShortcutLabel} · Quick prompt: ${quickPromptShortcutLabel} · Changes require restart`,
                                    `侧边栏：${sidebarShortcutLabel} · 独立窗口：${windowShortcutLabel} · 快捷提问：${quickPromptShortcutLabel} · 重启后生效`,
                                )}
                                control={
                                    <select
                                        id="keyboard-shortcut"
                                        value={keyboardShortcut}
                                        onChange={handleKeyboardShortcutChange}
                                        className="py-1 px-2 border preference-input text-sm"
                                        style={{ width: '40px', margin: 0 }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {'DGHJKMRVX'.split('').map((letter) => (
                                            <option key={letter} value={letter}>{letter}</option>
                                        ))}
                                    </select>
                                }
                            />
                            <SettingsRow
                                title={uiText("Add Selected Items and Collections to New Threads", "新建对话时添加选中的条目和分类")}
                                description={uiText("Automatically attach selected items and collections to new threads", "自动将文献库中选中的条目和分类加入新对话。")}
                                onClick={handleAddSelectedOnNewThreadToggle}
                                hasBorder
                                tooltip={uiText("When enabled, selected Zotero items and collections are attached when you start a new conversation, including from the quick prompt.", "开启后，新建对话时会自动附上 Zotero 中选中的条目和分类，通过快捷提问新建的对话也一样。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={addSelectedOnNewThread}
                                        onChange={handleAddSelectedOnNewThreadToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                            <SettingsRow
                                title={uiText("Add Selected Items When Opening", "打开 Beaver 时添加选中条目")}
                                description={uiText("Automatically attach selected items when opening Beaver", "打开 Beaver 时，自动添加文献库中选中的条目。")}
                                onClick={handleAddSelectedOnOpenToggle}
                                hasBorder
                                tooltip={uiText("When enabled, any items you have selected in Zotero will be automatically added as sources when you open Beaver.", "开启后，每次打开 Beaver 都会自动将 Zotero 中选中的条目作为来源。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={addSelectedOnOpen}
                                        onChange={handleAddSelectedOnOpenToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                            <SettingsRow
                                title={uiText("Run Status Popup", "任务状态浮窗")}
                                description={uiText("Show what Beaver is doing in the corner of the window while the sidebar is closed", "侧边栏关闭时，在窗口角落显示 Beaver 的任务进度。")}
                                onClick={handleRunStatusPopupToggle}
                                hasBorder
                                tooltip={uiText("When enabled, a small card in the bottom-right corner of the Zotero window shows the current run's progress, lets you approve pending changes, and reports when a response is ready.", "开启后，Zotero 右下角的浮窗会显示任务进度，供你审批待处理的更改，并在回复完成时通知你。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={runStatusPopupEnabled}
                                        onChange={handleRunStatusPopupToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                        </SettingsGroup>

                        <SectionLabel>{uiText("Citations", "引用")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText(`Citation Format: ${citationFormat ? 'Numeric' : 'Author-Year'}`, `引用格式：${citationFormat ? '数字编号' : '作者-年份'}`)}
                                description={uiText("Choose between numeric [1] or author-year (Smith, 2023) citations", "开启后使用数字编号 [1]，关闭后使用作者-年份（Smith, 2023）。")}
                                onClick={handleCitationFormatToggle}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={citationFormat}
                                        onChange={handleCitationFormatToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                            <SettingsRow
                                title={uiText("Keep Cited Passages Highlighted", "保持引用原文高亮")}
                                description={uiText("When enabled, Beaver marks cited passages with temporary Zotero annotations that disappear on your next click. When disabled, Beaver briefly flashes the passage instead.", "点击回答中的引文时，使用临时批注高亮原文，直到你再次点击。关闭后，原文仅短暂闪亮。")}
                                onClick={handleTemporaryCitationAnnotationsToggle}
                                hasBorder
                                tooltip={uiText("When disabled, citations use Zotero's transient PDF position highlight instead.", "关闭后，使用 Zotero 自带的 PDF 短暂高亮来定位引文。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={useTemporaryCitationAnnotations}
                                        onChange={handleTemporaryCitationAnnotationsToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                        </SettingsGroup>

                        <SectionLabel>{uiText("Notes", "笔记")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText("Add Provenance Note to Imported Items", "为导入的条目添加来源笔记")}
                                description={uiText("Add a child note with a conversation link to Beaver conversation", "添加一条子笔记，附上来源对话的链接。")}
                                onClick={handleAddProvenanceNoteToggle}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={addProvenanceNote}
                                        onChange={handleAddProvenanceNoteToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                            <SettingsRow
                                title={uiText("Preview Note Edits in Editor", "在编辑器中预览笔记修改")}
                                description={diffPreviewSupported
                                    ? uiText("Show proposed note edits inline in the Zotero note editor", "在 Zotero 笔记编辑器中直接显示修改建议。")
                                    : uiText("Requires Zotero 8 — unavailable on this version", "需要 Zotero 8，当前版本不可用。")}
                                onClick={diffPreviewSupported ? handleShowDiffPreviewToggle : undefined}
                                hasBorder
                                tooltip={uiText("When enabled, edit_note proposals appear as a colored diff directly in the note editor with Apply / Reject controls. When disabled, approvals fall back to the sidebar preview. Turn off if a Zotero update causes the in-editor preview to misbehave.", "开启后，笔记编辑器会用颜色标出修改建议，你可以选择应用或拒绝。关闭后，改在侧边栏预览和审批。如果更新 Zotero 后编辑器内的预览异常，请关闭此项。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={showDiffPreview && diffPreviewSupported}
                                        disabled={!diffPreviewSupported}
                                        onChange={handleShowDiffPreviewToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: diffPreviewSupported ? 'pointer' : 'not-allowed', margin: 0 }}
                                    />
                                }
                            />
                        </SettingsGroup>

                        <SectionLabel>{uiText("Accessibility", "辅助功能")}</SectionLabel>
                        <SettingsGroup>
                            <SettingsRow
                                title={uiText("Chat Line Spacing", "对话行距")}
                                description={uiText("Adjust the space between lines in chat messages", "调整对话消息的行间距。")}
                                control={
                                    <select
                                        id="beaver-chat-line-spacing"
                                        value={lineSpacing}
                                        onChange={(event) => setLineSpacing(event.target.value as ChatLineSpacing)}
                                        className="py-1 px-2 border preference-input text-sm"
                                        style={{ margin: 0 }}
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {Object.entries(CHAT_LINE_SPACING).map(([value, preset]) => (
                                            <option key={value} value={value}>{uiText(preset.label, value === "standard" ? "标准" : value === "relaxed" ? "宽松" : "加宽")}</option>
                                        ))}
                                    </select>
                                }
                            />
                            <SettingsRow
                                title={uiText("Announce Responses for Screen Readers", "通过屏幕阅读器朗读回复")}
                                hasBorder
                                description={uiText("Move focus to screen-reader text when Beaver starts and finishes generating a response", "开始生成回复和生成完成时，将焦点移至供屏幕阅读器朗读的文本。")}
                                onClick={handleFocusResponseForScreenReadersToggle}
                                tooltip={uiText("When enabled, focus moves from the chat input to screen-reader-only status text while Beaver generates, then to a screen-reader-only copy of the completed response.", "开启后，生成回复时焦点会从输入框移到状态提示，完成后再移到完整回复，供屏幕阅读器朗读。")}
                                control={
                                    <input
                                        type="checkbox"
                                        checked={focusResponseForScreenReaders}
                                        onChange={handleFocusResponseForScreenReadersToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                }
                            />
                        </SettingsGroup>

                        {/* These two preferences live on the account, so they are only
                            offered while signed in. */}
                        {user && (
                            <>
                                <SectionLabel>{uiText("Privacy", "隐私")}</SectionLabel>
                                <SettingsGroup>
                                    <SettingsRow
                                        title={uiText("Help Improve Beaver", "帮助改进 Beaver")}
                                        description={uiText("Share anonymized prompts to help improve Beaver", "分享匿名化的提示词，帮助改进 Beaver。")}
                                        onClick={handleConsentToggle}
                                        tooltip={uiText("When enabled, we use your prompts, queries, and AI responses to improve Beaver's features and performance. We automatically remove personal information and never share your PDFs, documents, or other files.", "开启后，Beaver 团队会使用你的提示词、查询和 AI 回复来改进功能与性能。系统会自动移除个人信息，且不会分享你的 PDF、文档或其他文件。")}
                                        control={
                                            <input
                                                type="checkbox"
                                                checked={consentToShare}
                                                onChange={handleConsentToggle}
                                                onClick={(e) => e.stopPropagation()}
                                                style={{ cursor: 'pointer', margin: 0 }}
                                            />
                                        }
                                    />
                                    <SettingsRow
                                        title={uiText("Email Notifications", "邮件通知")}
                                        description={uiText("Receive email updates about Beaver", "通过电子邮件接收 Beaver 的最新消息。")}
                                        onClick={handleEmailToggle}
                                        hasBorder
                                        control={
                                            <input
                                                type="checkbox"
                                                checked={emailNotifications}
                                                onChange={handleEmailToggle}
                                                onClick={(e) => e.stopPropagation()}
                                                style={{ cursor: 'pointer', margin: 0 }}
                                            />
                                        }
                                    />
                                </SettingsGroup>
                            </>
                        )}
                    </>
                )}

                {/* ===== SEARCH & FILES TAB ===== */}
                {effectiveActiveTab === 'sync' && (
                    <>
                        <CloudFeaturesBanner />
                        <SectionLabel>{uiText("Libraries", "文献库")}</SectionLabel>
                        <LibraryAccessList />

                        <BackgroundProcessingSection />
                    </>
                )}

                {/* ===== PERMISSIONS TAB ===== */}
                {effectiveActiveTab === 'permissions' && (
                    <PermissionsSection />
                )}

                {/* ===== PLAN & USAGE TAB ===== */}
                {effectiveActiveTab === 'billing' && (
                    <BillingSection />
                )}

                {/* ===== API KEYS TAB ===== */}
                {effectiveActiveTab === 'models' && (
                    <ApiKeysSection />
                )}

                {/* ===== ACTIONS TAB ===== */}
                {effectiveActiveTab === 'actions' && (
                    <ActionsPreferenceSection />
                )}

                {/* ===== ADVANCED TAB ===== */}
                {effectiveActiveTab === 'advanced' && (
                    <AdvancedSection />
                )}
                </div>
            </div>
        </div>
    );
};

export default PreferencePage;
