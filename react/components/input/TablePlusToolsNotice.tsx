import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import IconButton from '@beaver/agent-ui/primitives/IconButton';
import { AlertIcon, CancelIcon, Icon } from '../icons/icons';
import { tablePlusToolsNoticeAtom, tablePlusToolsNoticeDismissedAtom } from '../../atoms/chatAccess';
import { selectBeaverModelAtom } from '../../atoms/models';
import { requestPlusToolsAtom } from '../../atoms/ui';
import { setPref } from '../../../src/utils/prefs';
import { openPreferencesWindow } from '../../ui/openPreferencesWindow';

interface TablePlusToolsNoticeProps {
    /**
     * `band`: docked above the chat input, like the other composer bands.
     * `tray`: tucked under the input on the home page, where the feature
     * credits line sits.
     */
    placement: 'band' | 'tray';
}

/**
 * Tells a user on their own API key, with Plus Tools off, that Beaver can only
 * read the research table the message carries: filling and editing it are
 * Plus Tools. Offers the changes that fix it — switching to the Beaver model
 * or turning Plus Tools on, or getting credits when there are none for
 * either. Renders nothing otherwise (see `tablePlusToolsNoticeAtom`).
 */
const TablePlusToolsNotice: React.FC<TablePlusToolsNoticeProps> = ({ placement }) => {
    const notice = useAtomValue(tablePlusToolsNoticeAtom);
    const setDismissed = useSetAtom(tablePlusToolsNoticeDismissedAtom);
    const setRequestPlusTools = useSetAtom(requestPlusToolsAtom);
    const selectBeaverModel = useSetAtom(selectBeaverModelAtom);
    if (!notice) return null;

    const tables = notice.tableCount > 1 ? 'these tables' : 'this table';
    const them = notice.tableCount > 1 ? 'them' : 'it';

    // Kept from the composer's container, whose click handler focuses the editor.
    const handle = (action: () => void) => (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        action();
    };
    const link = (label: string, action: () => void) => (
        <a href="#" className="table-plus-tools-notice-link" onClick={handle(action)}>{label}</a>
    );

    const turnOnPlusTools = () => {
        setPref('requestPlusTools', true);
        setRequestPlusTools(true);
    };

    return (
        <div
            role="status"
            className={placement === 'band'
                ? 'composer-docked-bar table-plus-tools-notice display-flex flex-row items-start px-3 py-15 gap-2'
                : 'home-tray table-plus-tools-notice is-tray'}
        >
            {placement === 'band' && <Icon icon={AlertIcon} className="font-color-secondary scale-10 mt-010" />}
            <span className="table-plus-tools-notice-text">
                {uiText("With your API key, Beaver can only read", "使用自己的 API 密钥时，Beaver 只能读取")}{uiText(' ' + tables + '. ', notice.tableCount > 1 ? '这些表格。' : '此表格。')}
                {notice.fix === 'switch-model-or-plus-tools' ? (
                    <>
                        {link(uiText('Switch to the Beaver model', "切换到 Beaver 模型"), () => selectBeaverModel())}
                        {uiText(' or ', '或')}
                        {link(uiText('turn on Plus Tools', "开启 Plus 工具"), turnOnPlusTools)}
                        {uiText(` to fill and edit ${them}. Table fills are charged separately.`, "即可填充和编辑表格。填充表格将单独计费。")}
                    </>
                ) : (
                    <>
                        {uiText(`Filling and editing ${them} need credits. `, "填充和编辑表格需要点数。")}
                        {link(uiText('Get credits', "获取点数"), () => openPreferencesWindow('billing'))}
                    </>
                )}
            </span>
            <div className="flex-1" />
            <IconButton
                variant="ghost-secondary"
                icon={CancelIcon}
                ariaLabel={uiText("Dismiss", "关闭")}
                onClick={handle(() => setDismissed(true))}
                className="scale-85 mt-010"
            />
        </div>
    );
};

export default TablePlusToolsNotice;
