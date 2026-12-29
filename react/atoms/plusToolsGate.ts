import { actionDisplay } from '../utils/actionLabels';
import { uiText } from '../../src/utils/uiText';
import { atom } from 'jotai';
import type { Action } from '@beaver/agent-core/types/actions';
import { plusToolsAccessAtom } from './chatAccess';
import { requestPlusToolsAtom } from './ui';
import { addPopupMessageAtom } from '../utils/popupMessageUtils';
import { actionPlusToolsReason, plusToolsFix } from '../utils/plusToolsAccess';
import { setPref } from '../../src/utils/prefs';
import { openPreferencesWindow } from '../ui/openPreferencesWindow';

/**
 * Whether an action built on Plus Tools can start now. When it cannot, a popup
 * says why and offers the fix as a button (turn on Plus Tools, or get credits).
 *
 * Every button and menu that starts an action checks this, so an action is
 * blocked the same way wherever the user picks it. A free-credit task does
 * not: its setup selects the Beaver model and the server grants its credits
 * before the run's credit check.
 */
export const allowActionStartAtom = atom(
    null,
    (get, set, action: Action | Pick<Action, 'title' | 'shortTitle' | 'requiresPlusTools'>): boolean => {
        const access = get(plusToolsAccessAtom);
        const reason = actionPlusToolsReason(action, access);
        if (!reason) return true;
        const button = access.status === 'plus-tools-off'
            ? {
                text: uiText('Turn on Plus Tools', '启用 Plus 工具'),
                onClick: () => {
                    setPref('requestPlusTools', true);
                    set(requestPlusToolsAtom, true);
                },
            }
            : access.status === 'no-credits'
                ? { text: uiText('Get credits', '获取点数'), onClick: () => openPreferencesWindow('billing') }
                : undefined;
        const display = 'id' in action ? actionDisplay(action) : action;
        const name = display.shortTitle ?? display.title;
        set(addPopupMessageAtom, {
            type: 'warning',
            title: uiText(`${name} needs Plus Tools`, `「${name}」需要 Plus 工具`),
            // The title already says Plus Tools are needed.
            text: plusToolsFix(access) ?? uiText('Open Beaver and try again once it is ready.', '请打开 Beaver，待加载完成后重试。'),
            button,
            expire: true,
            duration: 8000,
        });
        return false;
    },
);
