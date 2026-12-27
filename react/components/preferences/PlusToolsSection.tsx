import React, { useCallback } from "react";
import { API_KEY_PRICING } from './CreditPricing';
import Button from "@beaver/agent-ui/primitives/Button";
import { SettingsGroup, SettingsRow, SectionLabel, DocLink } from "./components/SettingsElements";
import { setPref } from "../../../src/utils/prefs";
import { activePreferencePageTabAtom, requestPlusToolsAtom } from "../../atoms/ui";
import { remainingBeaverCreditsAtom } from "../../atoms/profile";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { uiText } from "../../../src/utils/uiText";

/** Plus Tools toggle for API-key users: status badge plus an enable/disable row keyed on credit balance. */
const PlusToolsSection: React.FC = () => {
    const setActiveTab = useSetAtom(activePreferencePageTabAtom);
    const [requestPlusTools, setRequestPlusTools] = useAtom(requestPlusToolsAtom);
    const remainingBeaverCredits = useAtomValue(remainingBeaverCreditsAtom);
    const hasCredits = remainingBeaverCredits > 0;

    const handleRequestPlusToolsToggle = useCallback(() => {
        const newValue = !requestPlusTools;
        setPref('requestPlusTools', newValue);
        setRequestPlusTools(newValue);
    }, [requestPlusTools, setRequestPlusTools]);

    return (
        <>
            <div className="display-flex flex-row gap-2">
                <SectionLabel>{uiText("Plus Tools", "Plus 工具")}</SectionLabel>
                {requestPlusTools ? (
                    hasCredits ? (
                        <span
                            className="text-sm font-color-secondary px-15 py-05 rounded-md bg-quinary border-quinary"
                            style={{
                                marginTop: '20px', marginBottom: '6px',
                                backgroundColor: 'var(--tag-green-quinary)',
                                color: 'var(--tag-green-secondary)',
                                borderColor: 'var(--tag-green-tertiary)',
                            }}
                        >
                            {uiText("Active", "已启用")}
                        </span>
                    ) : (
                        <span
                            className="text-sm font-color-secondary px-15 py-05 rounded-md bg-quinary border-quinary"
                            style={{
                                marginTop: '20px', marginBottom: '6px',
                                backgroundColor: 'var(--tag-orange-quinary)',
                                color: 'var(--tag-orange-secondary)',
                                borderColor: 'var(--tag-orange-tertiary)',
                            }}
                        >
                            {uiText("Paused · No credits", "已暂停 · 无点数")}
                        </span>
                    )
                ) : (
                    <span
                        className="text-sm font-color-secondary px-15 py-05 rounded-md bg-quinary border-quinary"
                        style={{ marginTop: '20px', marginBottom: '6px' }}
                    >
                        {uiText("Inactive", "未启用")}
                    </span>
                )}
            </div>
            <SettingsGroup className="bg-senary">
                <SettingsRow
                    className="items-start"
                    title={uiText("Use Plus Tools with your API key", "使用 API 密钥启用 Plus 工具")}
                    description={
                        <>
                            {requestPlusTools && !hasCredits && <>{uiText("Plus Tools are paused until you add credits.", "Plus 工具已暂停，添加点数后即可恢复。")} </>}
                            {uiText("Plus Tools let you fill research tables, run batch jobs and rank results with AI.", "Plus 工具可以借助 AI 填写研究表格、运行批处理任务并对结果进行排序。")}
                            {' '}{API_KEY_PRICING} {uiText('Your provider may charge separately.', '你的提供商可能会另行收费。')}
                            {' '}<DocLink path="credits">{uiText("See file, batch and table pricing", "查看文件、批处理和表格定价")}</DocLink>
                            {hasCredits ? (
                                <>
                                    <br /><br />
                                    <span className="font-semibold font-color-primary text-lg">{remainingBeaverCredits.toLocaleString()}</span>
                                    {' '}<span className="font-color-primary text-base">{requestPlusTools ? uiText('credits left', '点数剩余') : uiText('credits ready to use', '点数可用')}</span>
                                </>
                            ) : requestPlusTools && (
                                <>
                                    <br /><br />
                                    <Button variant="outline" className="mt-1" onClick={handleRequestPlusToolsToggle} style={{ padding: '4px 6px' }}>
                                        {uiText("Disable Plus Tools", "停用 Plus 工具")}
                                    </Button>
                                </>
                            )}
                        </>
                    }
                    control={hasCredits ? (
                        <Button variant={requestPlusTools ? 'outline' : 'solid'} className="mt-1" onClick={handleRequestPlusToolsToggle} style={{ padding: '4px 6px' }}>
                            {requestPlusTools ? uiText('Disable', '停用') : uiText('Enable', '启用')}
                        </Button>
                    ) : (
                        <Button variant="solid" className="mt-1" onClick={() => {
                            if (!requestPlusTools) handleRequestPlusToolsToggle();
                            setActiveTab('billing');
                        }} style={{ padding: '4px 6px' }}>
                            {uiText("Get credits", "获取点数")} &rarr;
                        </Button>
                    )}
                />
            </SettingsGroup>
        </>
    );
};

export default PlusToolsSection;
