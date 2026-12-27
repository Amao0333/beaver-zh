import React from "react";
import { uiText } from "../../../src/utils/uiText";
import PreferenceToggle from "./PreferenceToggle";
import { getPref, setPref } from "../../../src/utils/prefs";

interface AddSelectedItemsOnNewThreadToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

const AddSelectedItemsOnNewThreadToggle: React.FC<AddSelectedItemsOnNewThreadToggleProps> = ({ checked, onChange }) => {
    const handleChange = (newValue: boolean) => {
        setPref("addSelectedItemsOnNewThread", newValue);
        onChange(newValue);
    };

    return (
        <PreferenceToggle
            checked={checked}
            onChange={handleChange}
            title={uiText("Add Selected Items to New Threads", "将所选条目添加到新对话")}
            description={uiText("Automatically include items selected in Zotero when creating a new chat thread.", "新建对话时，自动添加在 Zotero 中选中的条目。")}
            tooltip={uiText("When enabled, any items you have selected in Zotero will be automatically added as sources when you start a new conversation thread.", "启用后，每次新建对话时，Beaver 都会自动将你在 Zotero 中选中的条目添加为来源。")}
        />
    );
};

export default AddSelectedItemsOnNewThreadToggle;
