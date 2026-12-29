import React from "react";
import { useAtomValue } from "jotai";
import { minimumFrontendVersionAtom } from "../../atoms/profile";
import { OnboardingHeader } from "./onboarding";
import { Icon, DownloadIcon, SettingsIcon, InformationCircleIcon } from "../icons/icons";
import { uiText } from "../../../src/utils/uiText";

/**
 * Update Required page - blocks access until user updates the plugin
 *
 * Shows when the backend requires a newer frontend version than currently installed.
 * Provides clear instructions on how to update via Zotero's plugin manager.
 */
const UpdateRequiredPage: React.FC = () => {
    const minimumVersion = useAtomValue(minimumFrontendVersionAtom);
    const currentVersion = Zotero.Beaver?.pluginVersion || uiText("unknown", "未知");

    const getHeaderMessage = () => {
        return (
            <div className="display-flex flex-col gap-4 py-2 mt-2">
                <div>
                    {uiText('A new version of Beaver is required to continue using the app.', '需要更新 Beaver 才能继续使用。')}
                </div>
                <div className="display-flex flex-row gap-3 items-start">
                    {/* <Icon icon={InformationCircleIcon} className="mt-020 scale-11" /> */}
                    <div className="display-flex flex-col gap-1">
                        <div>
                            {uiText('Current version: ', '当前版本：')}<span className="font-mono font-semibold">{currentVersion}</span>
                        </div>
                        <div>
                            {uiText('Required version: ', '最低要求版本：')}<span className="font-mono font-semibold">{minimumVersion}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div
            id="update-required-page"
            className="display-flex flex-col flex-1 min-h-0 min-w-0"
        >
            {/* Scrollable content area */}
            <div className="overflow-y-auto scrollbar flex-1 p-4 mr-1 display-flex flex-col">
                {/* Header */}
                <OnboardingHeader
                    title={uiText("Update Required", "需要更新")}
                    message={getHeaderMessage()}
                />

                {/* Main content */}
                <div className="display-flex flex-col gap-4 flex-1 mt-4">
                    {/* Update instructions */}
                    <div className="display-flex flex-col gap-3 p-4 rounded-lg bg-senary">
                        <div className="display-flex flex-row gap-3 items-start">
                            <Icon icon={DownloadIcon} className="mt-020 scale-12" />
                            <div className="display-flex flex-col gap-3 flex-1">
                                <div className="font-semibold">{uiText('How to update Beaver ZH', '如何更新 Beaver 中文版')}</div>
                                <ol className="display-flex flex-col gap-3" style={{ paddingInlineStart: '0px' }}>
                                    <li className="display-flex flex-row gap-2 items-start">
                                        <span className="font-semibold">1.</span>
                                        <span>
                                            <a className="text-link cursor-pointer" onClick={() => Zotero.launchURL('https://github.com/Amao0333/beaver-zh/releases')}>
                                                {uiText('Download the latest Beaver ZH XPI', '下载最新版 Beaver 中文版 XPI 文件')}
                                            </a>
                                            {uiText(', then in Zotero, select ', '，然后在 Zotero 中选择')}<span className="font-semibold">{uiText('Tools → Plugins', '工具 → 插件')}</span>
                                        </span>
                                    </li>
                                    <li className="display-flex flex-row gap-2 items-start">
                                        <span className="font-semibold">2.</span>
                                        <span className="display-flex flex-row gap-1 items-center flex-wrap">
                                            {uiText('Click on the settings icon', '点击设置图标')}
                                            <Icon icon={SettingsIcon} className="mx-05 mt-015" />
                                            {uiText(' and select ', '，然后选择')}<span className="font-semibold">{uiText('"Install Plugin From File…"', '“从文件安装插件…”')}</span>
                                        </span>
                                    </li>
                                    <li className="display-flex flex-row gap-2 items-start">
                                        <span className="font-semibold">3.</span>
                                        <span>{uiText('Select the Beaver ZH XPI and restart Zotero.', '选择 Beaver 中文版的 XPI 文件并重启 Zotero。')}</span>
                                    </li>
                                </ol>
                            </div>
                        </div>
                    </div>

                    {/* Alternative: Manual download */}
                    <div className="display-flex flex-col gap-3 p-4 rounded-lg border-quinary">
                        <div className="display-flex flex-row gap-3 items-start">
                            <span className="text-xl">
                                <Icon icon={InformationCircleIcon} className="scale-90" />
                            </span>
                            <div className="display-flex flex-col gap-2 flex-1">
                                <div className="font-semibold">{uiText('Already updated?', '已经更新过了？')}</div>
                                <div>
                                    {uiText("If you've already updated, try restarting Zotero or ", '如果你已经更新，请尝试重启 Zotero 或')}
                                    <a
                                        className="text-link cursor-pointer"
                                        onClick={() => Zotero.launchURL('https://github.com/Amao0333/beaver-zh/releases')}
                                    >
                                        {uiText('download the latest version manually', '手动下载最新版本')}
                                    </a>{uiText('.', '。')}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Spacer */}
                    <div className="flex-1" />
                </div>
            </div>
        </div>
    );
};

export default UpdateRequiredPage;
