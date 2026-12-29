import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import React, { useState, useCallback, useEffect, useMemo } from "react";
import { useAtom, useAtomValue } from 'jotai';
import { Icon, TickIcon, ArrowDownIcon, UploadCircleIcon, ImportIcon } from '../icons/icons';
import PlusSignIcon from '@beaver/agent-ui/icons/PlusSignIcon';
import Button from "@beaver/agent-ui/primitives/Button";
import { useSetAtom } from 'jotai';
import { Action, ActionCategory, ActionCategoryFilter, AppliesToFilter, generateActionId, matchesAppliesToFilter, targetsForAppliesToFilter, UNCATEGORIZED_FILTER } from "@beaver/agent-core/types/actions";
import { actionsAtom, saveActionsAtom, hideActionAtom, restoreActionAtom, resetActionToDefaultAtom, importActionAtom, reloadActionsAtom, showActionsTrayAtom } from "../../atoms/actions";
import { pendingActionsFilterAtom, pendingActionEditRequestAtom } from "../../atoms/ui";
import { importActionFromFile } from "../../utils/actionShareFile";
import { addPopupMessageAtom } from "../../utils/popupMessageUtils";
import { getActionCommand } from "@beaver/agent-ui/composer/slashCommands";
import { isBuiltinAction, getActionCustomizations, getHiddenBuiltinActions, hasOldCustomPrompts } from "../../types/actionStorage";
import ActionCard from "./ActionCard";
import HomeActionsSetting from "./HomeActionsSetting";
import PreferredLanguageSetting from "./PreferredLanguageSetting";
import MenuButton from "@beaver/agent-ui/primitives/MenuButton";
import { MenuItem } from "@beaver/agent-ui/primitives/ContextMenu";
import {DocLink, PageHeader, SectionLabel, SettingsGroup, SettingsRow} from "./components/SettingsElements";
import { uiText } from "../../../src/utils/uiText";
import { actionDisplay, actionCategoryText, appliesToFilterText } from "../../utils/actionLabels";

// Filter dimensions. "Applies to" decides where an action appears (Items
// covers both papers and their files); `category` only sets its icon. Both are
// shown on each action card.
const APPLIES_TO_FILTER_OPTIONS: AppliesToFilter[] = ["items", "note", "table", "collection", "global"];
const CATEGORY_FILTER_OPTIONS: ActionCategory[] = ["research", "write", "organize", "annotate"];

/** A radio-style filter menu row with a leading check column for the active option. */
const filterMenuItem = (label: string, isSelected: boolean, onSelect: () => void): MenuItem => ({
    label,
    role: 'menuitemradio',
    ariaChecked: isSelected,
    onClick: onSelect,
    customContent: (
        <div className="display-flex flex-row items-center gap-2 w-full min-w-0">
            <span className="display-flex items-center justify-center flex-shrink-0" style={{ width: 14 }}>
                {isSelected && <Icon icon={TickIcon} size={14} className="font-color-secondary" />}
            </span>
            <span className="flex-1 truncate text-base font-color-primary">{label}</span>
        </div>
    ),
});

const ActionsPreferenceSection: React.FC = () => {
    const surfaceWindow = useSurfaceWindow();

    // --- Atoms ---
    const actions = useAtomValue(actionsAtom);
    const saveActions = useSetAtom(saveActionsAtom);
    const hideAction = useSetAtom(hideActionAtom);
    const restoreAction = useSetAtom(restoreActionAtom);
    const resetActionToDefault = useSetAtom(resetActionToDefaultAtom);
    const importAction = useSetAtom(importActionAtom);
    const reloadActions = useSetAtom(reloadActionsAtom);
    const [showActionsTray, setShowActionsTray] = useAtom(showActionsTrayAtom);
    const addPopupMessage = useSetAtom(addPopupMessageAtom);

    // --- Filter state (null = show all for that dimension) ---
    const [targetFilter, setTargetFilter] = useState<AppliesToFilter | null>(null);
    const [categoryFilter, setCategoryFilter] = useState<ActionCategoryFilter | null>(null);
    const isFiltering = targetFilter !== null || categoryFilter !== null;

    const clearFilters = useCallback(() => {
        setTargetFilter(null);
        setCategoryFilter(null);
    }, []);

    // --- Incoming filter request (e.g. "Add Custom Action" on the homepage or
    // in a right-click menu) — apply it once, then clear it so it doesn't
    // reapply on remount ---
    const [pendingFilter, setPendingFilter] = useAtom(pendingActionsFilterAtom);
    useEffect(() => {
        if (!pendingFilter) return;
        setTargetFilter(pendingFilter.filter?.appliesTo ?? null);
        setCategoryFilter(pendingFilter.filter?.category ?? null);
        setPendingFilter(null);
    }, [pendingFilter, setPendingFilter]);

    // --- Incoming action-edit request (e.g. clicking an action pill in the
    // chat input). This effect only clears the filters so the target card is
    // rendered; the matching ActionCard consumes and clears the request once
    // it has actually mounted. Clearing the atom here would be batched with
    // the filter update, so a card hidden by an active filter would never see
    // the request. ---
    const [pendingActionEdit, setPendingActionEdit] = useAtom(pendingActionEditRequestAtom);
    useEffect(() => {
        if (!pendingActionEdit) return;
        if (!actions.some(a => a.id === pendingActionEdit.actionId)) {
            // This window may borrow another renderer's store, which has not
            // seen an action just saved elsewhere: reload from prefs first.
            // Still unknown (e.g. a deleted or hidden action) — drop the request.
            if (!reloadActions().some(a => a.id === pendingActionEdit.actionId)) setPendingActionEdit(null);
            return;
        }
        clearFilters();
    }, [pendingActionEdit, actions, clearFilters, setPendingActionEdit, reloadActions]);
    const handleForceEditHandled = useCallback(() => {
        setPendingActionEdit(null);
    }, [setPendingActionEdit]);

    // --- Action Change Handler ---
    const handleActionChange = useCallback((updatedAction: Action) => {
        const newActions = actions.map(a => a.id === updatedAction.id ? updatedAction : a);
        saveActions(newActions);
    }, [actions, saveActions]);

    // --- Add Action Handler ---
    // New action inherits the currently active "Applies to"/category filters (falling
    // back to general / no category when a dimension is unfiltered). Since it always matches
    // the active filter by construction, filters are left as-is and the new card appears
    // right in the filtered list.
    const handleAddAction = useCallback(() => {
        const targets = targetsForAppliesToFilter(targetFilter ?? 'global');
        const category = categoryFilter && categoryFilter !== UNCATEGORIZED_FILTER ? categoryFilter : undefined;
        const newAction: Action = {
            id: generateActionId(),
            title: "",
            text: "",
            targets,
            category,
            sortOrder: 999,
        };
        saveActions([...actions, newAction]);
    }, [actions, saveActions, targetFilter, categoryFilter]);

    // --- Import Action Handler ---
    // Import a shared action or Skill (resolving id + /command clashes),
    // then reveal the new action and open it in edit mode so the user can review
    // it. A renamed command is surfaced in a popup.
    const handleImportAction = useCallback((kind: 'action' | 'skill') => {
        (async () => {
            const result = await importActionFromFile(surfaceWindow, kind);
            if (!result) return; // user cancelled the file picker
            if (!result.ok) {
                addPopupMessage({ type: 'error', title: uiText('Import failed', '导入失败'), text: result.error, expire: true });
                return;
            }
            const { action, command, commandRenamed } = importAction(result.action);
            if (kind === 'skill') {
                addPopupMessage({
                    type: 'info',
                    title: uiText('Skill imported', '已导入 Skill'),
                    text: uiText(
                        `Review the prompt, then choose /${command} in chat to use it.`,
                        `请先检查提示词，再在对话中选择 /${command} 使用。`,
                    ),
                    expire: true,
                });
            } else if (commandRenamed) {
                addPopupMessage({
                    type: 'info',
                    title: uiText('Action imported', '快捷操作已导入'),
                    text: uiText(
                        `A /${getActionCommand(result.action)} command already existed, so this one was added as /${command}.`,
                        `/${getActionCommand(result.action)} 命令已存在，因此此快捷操作已作为 /${command} 添加。`,
                    ),
                    expire: true,
                });
            }
            // Reveal the new card and open it in edit mode.
            setPendingActionEdit({ actionId: action.id, requestId: Date.now() });
        })().catch(() => {
            addPopupMessage({ type: 'error', title: uiText('Import failed', '导入失败'), text: uiText('Could not import the action.', '无法导入该快捷操作。'), expire: true });
        });
    }, [surfaceWindow, importAction, addPopupMessage, setPendingActionEdit]);

    // --- Remove Action Handler ---
    const handleRemoveAction = useCallback((id: string) => {
        const newActions = actions.filter(a => a.id !== id);
        saveActions(newActions);
    }, [actions, saveActions]);

    // --- Duplicate Action Handler ---
    // Reuse the import path: it mints a fresh id (the source id always collides)
    // and a suffixed /command, appends a custom copy, and we open it in edit mode.
    const handleDuplicateAction = useCallback((action: Action) => {
        const { action: copy } = importAction({
            ...action,
            title: `${action.title} ${uiText('(copy)', '（副本）')}`,
        });
        setPendingActionEdit({ actionId: copy.id, requestId: Date.now() });
    }, [importAction, setPendingActionEdit]);

    // --- Filtered actions (AND across the two dimensions) ---
    const filteredActions = useMemo(() => actions.filter(a =>
        (targetFilter === null || matchesAppliesToFilter(a.targets, targetFilter)) &&
        (categoryFilter === null
            || (categoryFilter === UNCATEGORIZED_FILTER ? !a.category : a.category === categoryFilter))
    ), [actions, targetFilter, categoryFilter]);

    // --- Filter menu items ---
    const targetFilterItems: MenuItem[] = useMemo(() => [
        filterMenuItem(uiText('All', '全部'), targetFilter === null, () => setTargetFilter(null)),
        { label: '', isDivider: true, onClick: () => {} },
        ...APPLIES_TO_FILTER_OPTIONS.map(option =>
            filterMenuItem(appliesToFilterText(option), targetFilter === option, () => setTargetFilter(option))
        ),
    ], [targetFilter]);

    const categoryFilterItems: MenuItem[] = useMemo(() => [
        filterMenuItem(uiText('All categories', '所有类别'), categoryFilter === null, () => setCategoryFilter(null)),
        { label: '', isDivider: true, onClick: () => {} },
        ...CATEGORY_FILTER_OPTIONS.map(cat =>
            filterMenuItem(actionCategoryText(cat), categoryFilter === cat, () => setCategoryFilter(cat))
        ),
        filterMenuItem(actionCategoryText(undefined), categoryFilter === UNCATEGORIZED_FILTER, () => setCategoryFilter(UNCATEGORIZED_FILTER)),
    ], [categoryFilter]);

    const targetButtonLabel = targetFilter
        ? uiText(`Applies to: ${appliesToFilterText(targetFilter)}`, `适用范围：${appliesToFilterText(targetFilter)}`)
        : uiText('Applies to: All', '适用范围：全部');
    const categoryButtonLabel = categoryFilter === null
        ? uiText('All categories', '所有类别')
        : categoryFilter === UNCATEGORIZED_FILTER
            ? actionCategoryText(undefined)
            : actionCategoryText(categoryFilter);

    // No background when a filter dimension is unset ("All ..."); a filled, bordered
    // chip once it's narrowed down, so the active filters stand out at a glance.
    const targetButtonVariant = targetFilter !== null ? 'surface' : 'outline';
    const categoryButtonVariant = categoryFilter !== null ? 'surface' : 'outline';

    // --- Override Status ---
    const overriddenBuiltinIds = useMemo(() => {
        const c = getActionCustomizations();
        return new Set(
            Object.entries(c.overrides)
                .filter(([id, override]) =>
                    isBuiltinAction(id) &&
                    Object.keys(override).some(k => k !== 'hidden' && override[k as keyof typeof override] !== undefined)
                )
                .map(([id]) => id)
        );
    }, [actions]);

    const hiddenBuiltins = useMemo(() => getHiddenBuiltinActions(), [actions]);

    return (
        <>
            <PageHeader title={uiText("Actions", "快捷操作")}>
                <strong>{uiText("Actions", "快捷操作")}</strong>{uiText("", " ")}{uiText("are ready-made prompts for research tasks you repeat: finding papers, writing a literature review, annotating a PDF with colors.", "是为重复性研究任务准备的现成提示词：查找文献、撰写文献综述、用颜色为 PDF 添加批注。")}
                {uiText("Start one from the buttons on the home screen, from the bar under the message box when something is selected or open, by typing ", "可以从主屏幕上的按钮、选中或打开内容时消息框下方的快捷栏、在消息框中键入 ")}<strong>/</strong>{uiText(" in the message box, or from Zotero's right-click menu.", "，或从 Zotero 的右键菜单启动。")}
                {uiText("Edit the ones below or create your own.", "编辑下方的快捷操作，或创建属于你自己的。")}
                {' '}<DocLink path="actions">{uiText("Learn more", "了解更多")}</DocLink>{uiText(".", "。")}
            </PageHeader>

            <SectionLabel>{uiText("Home screen", "主屏幕")}</SectionLabel>
            <HomeActionsSetting />
            <SettingsGroup className="mt-4">
                <SettingsRow
                    title={uiText("Actions for your selection", "针对所选内容的快捷操作")}
                    description={uiText("When you select an item or collection, or open a file, a bar under the message box lists the actions you can run on it.", "选中条目或分类，或打开文件时，消息框下方会出现一个快捷栏，列出可对其运行的快捷操作。")}
                    onClick={() => setShowActionsTray(!showActionsTray)}
                    control={
                        <input
                            type="checkbox"
                            checked={showActionsTray}
                            onChange={() => setShowActionsTray(!showActionsTray)}
                            onClick={(e) => e.stopPropagation()}
                            style={{ cursor: 'pointer', margin: 0 }}
                        />
                    }
                />
            </SettingsGroup>

            <PreferredLanguageSetting />

            <SettingsGroup className="mb-3">
                <SettingsRow
                    title={uiText('Skills for chat', '对话 Skill')}
                    announceDescription
                    description={uiText(
                        'Import trusted SKILL.md instructions locally. Scripts and related files are ignored. Review the prompt and select /name in chat. Sending shares the prompt with Beaver and your selected model.',
                        '只在本地导入可信的 SKILL.md 提示词，忽略脚本和配套文件。检查内容后，在对话中输入 / 并选择该命令。发送消息时，提示词会交给 Beaver 和所选模型。',
                    )}
                    control={
                        <Button variant="outline" icon={ImportIcon} aria-label={uiText('Import Skill', '导入 Skill')} onClick={() => handleImportAction('skill')}>
                            {uiText('Import Skill', '导入 Skill')}
                        </Button>
                    }
                />
            </SettingsGroup>

            <SectionLabel
                actions={
                    <div className="display-flex flex-row items-center gap-3">
                        <Button
                            variant="outline"
                            className="text-base"
                            icon={ImportIcon}
                            style={{ padding: '4px 6px' }}
                            onClick={() => handleImportAction('action')}
                            title={uiText("Import an action from a .beaveraction file", "从 .beaveraction 文件导入快捷操作")}
                        >
                            {uiText("Import", "导入")}
                        </Button>
                        <Button
                            variant="solid"
                            className="text-base"
                            icon={PlusSignIcon}
                            style={{ padding: '4px 6px' }}
                            onClick={handleAddAction}
                        >
                            {uiText("New Action", "新建快捷操作")}
                        </Button>
                    </div>
                }
            >
                {uiText("All actions", "所有快捷操作")}
            </SectionLabel>

            {/* Filter toolbar — narrow the list by target and/or category */}
            <div className="display-flex flex-row flex-1 items-center gap-3 flex-wrap mb-15 mt-4" style={{ paddingLeft: '2px' }}>
                <div className="display-flex flex-row items-center gap-1 p-1">
                    {/* <Icon icon={FilterIcon} size={14} className="font-color-primary flex-shrink-0" /> */}
                    <span className="text-base font-color-secondary">{uiText("Show:", "显示：")}</span>
                </div>
                <MenuButton
                    menuItems={targetFilterItems}
                    buttonLabel={targetButtonLabel}
                    variant={targetButtonVariant}
                    rightIcon={ArrowDownIcon}
                    ariaLabel={uiText("Filter by what actions apply to", "按适用范围筛选")}
                    className="text-sm"
                    style={{ padding: '3px 8px' }}
                    maxWidth="200px"
                />
                <MenuButton
                    menuItems={categoryFilterItems}
                    buttonLabel={categoryButtonLabel}
                    variant={categoryButtonVariant}
                    rightIcon={ArrowDownIcon}
                    ariaLabel={uiText("Filter by category", "按类别筛选")}
                    className="text-sm"
                    style={{ padding: '3px 8px' }}
                    maxWidth="200px"
                />
                {isFiltering && (
                    <>
                        <Button
                            variant="ghost-secondary"
                            style={{ padding: "3px 8px" }}
                            onClick={clearFilters}
                        >
                            {uiText("Clear", "清除")}
                        </Button>
                        <div className="flex-1"></div>
                        <span className="text-base font-color-secondary px-15">
                            {uiText(`${filteredActions.length} of ${actions.length}`, `${actions.length} 个中的 ${filteredActions.length} 个`)}
                        </span>
                    </>
                )}
            </div>

            {filteredActions.length === 0 ? (
                <div className="text-base font-color-tertiary" style={{ padding: '12px 4px' }}>
                    {uiText("No actions match the selected filters.", "没有符合所选筛选条件的快捷操作。")}
                </div>
            ) : (
                <div className="display-flex flex-col" style={{ gap: '8px' }}>
                    {filteredActions.map((action: Action) => {
                        const builtin = isBuiltinAction(action.id);
                        const overridden = overriddenBuiltinIds.has(action.id);
                        // A retired built-in has no default to reset to.
                        return (
                            <ActionCard
                                key={action.id}
                                action={action}
                                onChange={handleActionChange}
                                onRemove={() => handleRemoveAction(action.id)}
                                onHide={builtin ? () => hideAction(action.id) : undefined}
                                onResetToDefault={builtin && overridden && !action.deprecated ? () => resetActionToDefault(action.id) : undefined}
                                onDuplicate={() => handleDuplicateAction(action)}
                                isBuiltin={builtin}
                                isOverridden={overridden}
                                forceEdit={pendingActionEdit?.actionId === action.id}
                                onForceEditHandled={handleForceEditHandled}
                            />
                        );
                    })}
                </div>
            )}

            {/* Deleted built-ins restore section. Built-ins can't be truly removed, so
                "Delete" hides them; they land here and can be restored. */}
            {hiddenBuiltins.length > 0 && (
                <details className="mt-4">
                    <summary className="text-sm font-color-secondary cursor-pointer">
                        {uiText(`Deleted actions (${hiddenBuiltins.length})`, `已删除的快捷操作（${hiddenBuiltins.length}）`)}
                    </summary>
                    <div className="display-flex flex-col gap-2 mt-2">
                        {hiddenBuiltins.map(action => (
                            <div key={action.id} className="display-flex flex-row items-center justify-between px-2 py-1">
                                <span className="text-sm font-color-secondary">{actionDisplay(action).title}</span>
                                <Button
                                    variant="outline"
                                    style={{ padding: "2px 8px" }}
                                    onClick={() => restoreAction(action.id)}
                                >
                                    <span className="text-xs">{uiText("Restore", "恢复")}</span>
                                </Button>
                            </div>
                        ))}
                    </div>
                </details>
            )}
        </>
    );
};

export default ActionsPreferenceSection;
