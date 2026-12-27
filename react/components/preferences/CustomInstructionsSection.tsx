import React, { useState } from "react";
import { SectionLabel } from "./components/SettingsElements";
import { getPref, setPref } from "../../../src/utils/prefs";
import { logger } from "@beaver/agent-core/platform/logger";
import { uiText } from "../../../src/utils/uiText";


const CustomInstructionsSection: React.FC = () => {

    // --- Atoms ---
    const [customInstructions, setCustomInstructions] = useState(() => getPref('customInstructions'));
    const [readerExplainPrompt, setReaderExplainPrompt] = useState(() => getPref('readerExplainPrompt'));

    // --- Save Preferences ---
    const handlePrefSave = (key: "customInstructions" | "readerExplainPrompt", value: string) => {
        if (value !== getPref(key)) {
            setPref(key, value);
            logger(`Saved pref ${key}`);
        }
    };

    // --- Custom Instructions Change Handler ---
    const handleCustomInstructionsChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = event.target.value;
        setCustomInstructions(newValue);
        handlePrefSave('customInstructions', newValue);
    };

    // --- Reader Explain Prompt Change Handler ---
    const handleReaderExplainPromptChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = event.target.value;
        setReaderExplainPrompt(newValue);
        handlePrefSave('readerExplainPrompt', newValue);
    };


    return (
        <>
            <SectionLabel>{uiText("Custom Instructions", "自定义指令")}</SectionLabel>
            <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                {uiText("Custom instructions are added to all chats and help steer responses. (Max ~250 words)", "自定义指令会添加到所有对话中，帮助引导响应。（约 250 词以内）")}
            </div>
            <div className="custom-prompt-card" style={{ cursor: 'default' }}>
                <textarea
                    value={customInstructions}
                    onChange={handleCustomInstructionsChange}
                    placeholder={uiText("Enter custom instructions here...", "在此输入自定义指令...")}
                    aria-label={uiText("Custom instructions", "自定义指令")}
                    rows={5}
                    className="chat-input custom-prompt-edit-textarea text-base"
                    style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
                    maxLength={1500}
                />
            </div>

            <SectionLabel>{uiText("Reader Explain Prompt", "阅读器解释提示词")}</SectionLabel>
            <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                {uiText("The prompt sent when you click \"Explain\" on selected text or annotations in the PDF reader. Replies to the default prompt use your Language for Actions (on the Actions page); a changed prompt is answered in the language you write it in.", "在 PDF 阅读器中选中文本或批注并点击 \"解释\" 时发送的提示词。回复默认提示词时使用你的快捷操作语言（在快捷操作页面设置）；更改提示词后，将用你所写的语言回复。")}
            </div>
            <div className="custom-prompt-card" style={{ cursor: 'default' }}>
                <textarea
                    value={readerExplainPrompt}
                    onChange={handleReaderExplainPromptChange}
                    placeholder={uiText("Explain the selected passage or annotation(s) from this paper in plain language...", "用通俗语言解释本文选中的段落或批注...")}
                    aria-label={uiText("Reader explain prompt", "阅读器解释提示词")}
                    rows={4}
                    className="chat-input custom-prompt-edit-textarea text-base"
                    style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical' }}
                    maxLength={1500}
                />
            </div>
        </>
    );
};

export default CustomInstructionsSection;
