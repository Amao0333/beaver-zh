import React from "react";
import { uiText } from "../../../src/utils/uiText";
import PreferenceToggle from "./PreferenceToggle";

interface HelpImproveBeaverToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
}

const HelpImproveBeaverToggle: React.FC<HelpImproveBeaverToggleProps> = ({ checked, onChange, disabled }) => {
    return (
        <PreferenceToggle
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            title={uiText("Help Improve Beaver", "帮助改进 Beaver")}
            subtitle={uiText("(optional)", "（可选）")}
            description={uiText("Share anonymized prompts to help improve Beaver", "分享经过匿名处理的提示词，帮助改进 Beaver")}
            tooltip={uiText(
                "When enabled, we use your prompts, queries, and AI responses to improve Beaver's features and performance. We automatically remove personal information and never share your PDFs, documents, or other files. You can change this setting anytime.",
                "启用后，我们会使用你的提示词、查询内容和 AI 回复来改进 Beaver 的功能和性能。我们会自动移除个人信息，绝不会分享你的 PDF、文档或其他文件。你可以随时更改此设置。"
            )}
        />
    );
};

export default HelpImproveBeaverToggle;
