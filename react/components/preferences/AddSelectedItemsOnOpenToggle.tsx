import React from "react";
import { uiText } from "../../../src/utils/uiText";
import PreferenceToggle from "./PreferenceToggle";
import { getPref, setPref } from "../../../src/utils/prefs";

interface AddSelectedItemsOnOpenToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

const AddSelectedItemsOnOpenToggle: React.FC<AddSelectedItemsOnOpenToggleProps> = ({ checked, onChange }) => {
    const handleChange = (newValue: boolean) => {
        setPref("addSelectedItemsOnOpen", newValue);
        onChange(newValue);
    };

    return (
        <PreferenceToggle
            checked={checked}
            onChange={handleChange}
            title={uiText("Add Selected Items When Opening Beaver", "打开 Beaver 时添加所选条目")}
            description={uiText("Automatically include items selected in Zotero when opening the Beaver sidebar.", "打开 Beaver 侧边栏时，自动添加在 Zotero 中选中的条目。")}
            tooltip={uiText("When enabled, any items you have selected in Zotero will be automatically added as sources when you open Beaver.", "启用后，每次打开 Beaver 时，都会自动将你在 Zotero 中选中的条目添加为来源。")}
        />
    );
};

export default AddSelectedItemsOnOpenToggle;
