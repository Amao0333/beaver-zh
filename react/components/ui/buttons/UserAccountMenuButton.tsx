import React from 'react';
import { uiText } from '../../../../src/utils/uiText';
import MenuButton from '@beaver/agent-ui/primitives/MenuButton';
import { MenuItem } from '@beaver/agent-ui/primitives/ContextMenu';
import { SettingsIcon, UserIcon, LogoutIcon, BugIcon, InformationCircleIcon } from '../../icons/icons';
import { isErrorReportDialogVisibleAtom } from '../../../atoms/ui';
import { useAtomValue, useSetAtom } from 'jotai';
import { updateRequiredAtom } from '../../../atoms/profile';
import { logoutAtom, userAtom } from '../../../atoms/auth';
import { openPreferencesWindow } from '../../../ui/openPreferencesWindow';

interface UserAccountMenuButtonProps {
    className?: string;
    ariaLabel?: string;
}

/**
 * The account menu's entries. Shared by the header button and the separate
 * window's account footer, so the two surfaces offer the same actions.
 */
export function useAccountMenuItems(): MenuItem[] {
    const updateRequired = useAtomValue(updateRequiredAtom);
    const setErrorReportDialogVisible = useSetAtom(isErrorReportDialogVisibleAtom);
    const logout = useSetAtom(logoutAtom);
    const user = useAtomValue(userAtom);

    // Settings is hidden when an update is required.
    return [
        ...(!updateRequired ? [{
            label: uiText("Settings", "设置"),
            onClick: () => openPreferencesWindow(),
            icon: SettingsIcon,
            disabled: false,
        }] : []),
        {
            label: uiText("Manage Account", "管理账户"),
            onClick: () => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/login${user?.email ? `?email=${encodeURIComponent(user.email)}` : ''}`),
            icon: UserIcon,
            disabled: false,
        },
        {
            label: uiText("Get Help", "获取帮助"),
            onClick: () => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/docs/getting-started`),
            icon: InformationCircleIcon,
            disabled: false,
        },
        {
            label: uiText("Report Error", "报告错误"),
            onClick: () => setErrorReportDialogVisible(true),
            icon: BugIcon,
            disabled: false,
        },
        {
            label: uiText("Logout", "退出登录"),
            onClick: async () => {
                logout();
            },
            icon: LogoutIcon,
        }
    ];
}

/**
 * Button component that shows user account menu in a dropdown menu
 */
const UserAccountMenuButton: React.FC<UserAccountMenuButtonProps> = ({
    className = '',
    ariaLabel = uiText("User Account Menu", "账户菜单"),
}) => {
    const menuItems = useAccountMenuItems();

    return (
        <MenuButton
            menuItems={menuItems}
            variant="ghost"
            icon={UserIcon}
            className={className}
            ariaLabel={ariaLabel}
            tooltipContent={uiText("User account and settings", "账户与设置")}
            showArrow={true}
        />
    );
};

export default UserAccountMenuButton;
