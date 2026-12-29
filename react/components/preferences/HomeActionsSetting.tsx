import { uiText } from "../../../src/utils/uiText";
import { actionDisplay } from '../../utils/actionLabels';
import React from "react";
import { useAtom, useAtomValue } from "jotai";
import { HomeShortcutEditor } from "@beaver/agent-ui/chat/HomeShortcutEditor";
import { editShortcuts } from "@beaver/agent-ui/chat/homeShortcuts";
import { actionsAtom, homeActionIdsAtom, homeActionsAtom } from "../../atoms/actions";
import { DEFAULT_HOME_ACTION_IDS, MAX_HOME_ACTIONS, serializeHomeActionIds } from "../../utils/homeActions";

const HomeActionsSetting: React.FC = () => {
    const actions = useAtomValue(actionsAtom);
    const homeActions = useAtomValue(homeActionsAtom);
    const [storedIds, setHomeActionIds] = useAtom(homeActionIdsAtom);

    // Edit the visible list so deleted actions drop out on the next save.
    const ids = homeActions.map(action => action.id);
    return (
        <div className="display-flex flex-col gap-2">
            <div className="font-color-secondary text-base" style={{ paddingLeft: '2px' }}>
                {uiText("Buttons under the message box on the home screen. A click adds the action to your message.", "主屏幕消息框下方的按钮。点击即可将此快捷操作添加到消息中。")}
            </div>
            <HomeShortcutEditor
                shortcuts={homeActions.map(actionDisplay)}
                choices={actions.filter(action => action.text.trim().length > 0).map(actionDisplay)}
                limit={MAX_HOME_ACTIONS}
                isDefault={serializeHomeActionIds(storedIds) === ''}
                onEdit={edit => setHomeActionIds(editShortcuts(ids, edit, DEFAULT_HOME_ACTION_IDS, MAX_HOME_ACTIONS))}
            />
        </div>
    );
};

export default HomeActionsSetting;
