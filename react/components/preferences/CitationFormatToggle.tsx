import React from "react";
import { uiText } from "../../../src/utils/uiText";
import { getPref, setPref } from "../../../src/utils/prefs";

interface CitationFormatToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

const CitationFormatToggle: React.FC<CitationFormatToggleProps> = ({ checked, onChange }) => {
    const format = checked ? uiText("Numeric", "数字编号") : uiText("Author-Year", "作者-年份");

    const handleToggle = () => {
        const newFormat = checked ? "author-year" : "numeric";
        setPref("citationFormat", newFormat);
        onChange(!checked);
    };

    return (
        <div
            className="display-flex flex-col rounded-md cursor-pointer"
            onClick={handleToggle}
            title={uiText("Switch between author-year (e.g., Smith, 2023) and numeric (e.g., [1]) citation formats", "在作者-年份（如 Smith, 2023）和数字编号（如 [1]）两种引用格式之间切换")}
        >
            <div className="display-flex flex-row gap-2 items-start">
                <input
                    type="checkbox"
                    className="mr-1 scale-90 mt-020"
                    style={{minWidth: 'auto'}}
                    aria-label={uiText(`Citation format: ${format}`, `引用格式：${format}`)}
                    checked={checked}
                    onChange={handleToggle}
                    onClick={(e) => e.stopPropagation()}
                />

                <div className="display-flex flex-col gap-05">
                    <div className="display-flex flex-col gap-1 items-start">
                        <div className="display-flex flex-row gap-2 items-center">
                            <div className="font-color-primary text-base">
                                {uiText(`Citation Format: ${format}`, `引用格式：${format}`)}
                            </div>
                        </div>
                        <div className="font-color-secondary text-sm">
                            {uiText("Choose between numeric [1] or author-year (Smith, 2023) citations", "选择数字编号 [1] 或作者-年份（Smith, 2023）引用格式")}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CitationFormatToggle;
