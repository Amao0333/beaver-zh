import React from "react";
import { uiText } from "../../../src/utils/uiText";
import PreferenceToggle from "./PreferenceToggle";

interface EmailToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
}

const EmailToggle: React.FC<EmailToggleProps> = ({ checked, onChange, disabled }) => {
    return (
        <PreferenceToggle
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            title={uiText("Email updates about Beaver", "通过电子邮件接收 Beaver 最新动态")}
            subtitle={uiText("(optional)", "（可选）")}
            // description="Receive email updates about Beaver"
            // tooltip="When enabled, you will receive email notifications for updates and important announcements."
        />
    );
};

export default EmailToggle;
