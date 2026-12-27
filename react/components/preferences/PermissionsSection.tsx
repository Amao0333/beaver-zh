import { usePreference } from '../../hooks/usePreference';
import React, { useCallback, useState } from "react";
import {SettingsGroup, SettingsRow, SectionLabel, DocLink, SectionDescription} from "./components/SettingsElements";
import DeferredToolPreferenceSetting from "./DeferredToolPreferenceSetting";
import { getPref, setPref } from "../../../src/utils/prefs";
import { uiText } from "../../../src/utils/uiText";


const PermissionsSection: React.FC = () => {

    // --- Atoms: Permissions ---
    const [enableSystemNotifications, setEnableSystemNotifications] = usePreference(() => getPref('enableSystemNotifications'));
    const [enableResponseCompleteNotifications, setEnableResponseCompleteNotifications] = usePreference(() => getPref('enableResponseCompleteNotifications'));
    const [accessRemoteFiles, setAccessRemoteFiles] = usePreference(() => getPref('accessRemoteFiles'));

    // --- Handle System Notifications Toggle ---
    const handleEnableSystemNotificationsToggle = useCallback(() => {
        const newValue = !enableSystemNotifications;
        setPref('enableSystemNotifications', newValue);
        setEnableSystemNotifications(newValue);
    }, [enableSystemNotifications]);

    // --- Handle Response Complete Notifications Toggle ---
    const handleEnableResponseCompleteNotificationsToggle = useCallback(() => {
        const newValue = !enableResponseCompleteNotifications;
        setPref('enableResponseCompleteNotifications', newValue);
        setEnableResponseCompleteNotifications(newValue);
    }, [enableResponseCompleteNotifications]);

    // --- Handle Access Remote Files Toggle ---
    const handleAccessRemoteFilesToggle = useCallback(() => {
        const newValue = !accessRemoteFiles;
        setPref('accessRemoteFiles', newValue);
        setAccessRemoteFiles(newValue);
    }, [accessRemoteFiles]);

    return (
        <>
            <SectionLabel>{uiText("Library Modifications", "文献库修改")}</SectionLabel>
            <SectionDescription>
                {uiText("When Beaver modifies your library, all changes require your approval by default (the only exception is when Beaver creates a new note). You can change this behavior here. Be careful, Beaver might make changes you didn't expect.", "Beaver 修改你的文献库时，默认所有更改都需要你的批准（唯一的例外是 Beaver 创建新笔记）。你可以在此更改此行为。请注意，Beaver 可能会做出你意想不到的更改。")}

                {uiText("For more details, see documentation on", "更多详情，请参阅")} <DocLink path="editing-metadata">{uiText("editing metadata", "编辑元数据")}</DocLink> {uiText("and", "和")} <DocLink path="library-management">{uiText("organizing your library items", "整理文献库条目")}</DocLink>{uiText(".", "。")}
            </SectionDescription>
            <SettingsGroup>
                <div style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="edit_metadata"
                        label={uiText("Metadata Edits", "元数据编辑")}
                        description={uiText("Changes to item titles, authors, abstracts, and other metadata", "修改条目标题、作者、摘要及其他元数据")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="create_note"
                        label={uiText("Note Creation", "创建笔记")}
                        description={uiText("Creating new Zotero notes", "创建新的 Zotero 笔记")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="edit_note"
                        label={uiText("Note Edits", "编辑笔记")}
                        description={uiText("Changes to Zotero note content", "修改 Zotero 笔记内容")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="create_highlight_annotations"
                        label={uiText("PDF Annotations", "PDF 批注")}
                        description={uiText("Creating and editing annotations. Deleting annotations always asks for confirmation.", "创建和编辑批注。删除批注始终会要求确认。")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="create_items"
                        label={uiText("Item Imports", "条目导入")}
                        description={uiText("Importing new items from external sources", "从外部来源导入新条目")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="create_collection"
                        label={uiText("Item Organization", "条目整理")}
                        description={uiText("Creating collections and adding or removing tags and collections on selected items", "创建分类，以及在所选条目上添加或移除标签和分类")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="merge_items"
                        label={uiText("Duplicate Merges", "重复条目合并")}
                        description={uiText("Combining duplicate records with undo support", "合并重复记录，支持撤销")}
                    />
                </div>
                <div className="border-top-quinary" style={{ padding: '8px 12px' }}>
                    <DeferredToolPreferenceSetting
                        toolName="manage_tags"
                        label={uiText("Tag & Collection Management", "标签与分类管理")}
                        description={uiText("Library-wide tag and collection rename, move, merge, and delete operations", "在整个文献库中重命名、移动、合并和删除标签和分类")}
                    />
                </div>
            </SettingsGroup>

            <SectionLabel>{uiText("System Notifications", "系统通知")}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("Allow Notifications", "允许通知")}
                    description={uiText("Get notified when a chat needs your input or a response fails or is interrupted.", "当对话需要你的输入，或响应失败或被中断时收到通知。")}
                    onClick={handleEnableSystemNotificationsToggle}
                    hasBorder
                    control={
                        <input
                            type="checkbox"
                            checked={enableSystemNotifications}
                            onChange={handleEnableSystemNotificationsToggle}
                            onClick={(e) => e.stopPropagation()}
                            style={{ cursor: 'pointer', margin: 0 }}
                        />
                    }
                />
                <SettingsRow
                    title={uiText("Completed Responses", "完成的响应")}
                    description={uiText("Also notify me when a response is ready.", "响应准备好时也通知我。")}
                    disabled={!enableSystemNotifications}
                    onClick={handleEnableResponseCompleteNotificationsToggle}
                    hasBorder
                    control={
                        <input
                            type="checkbox"
                            disabled={!enableSystemNotifications}
                            checked={enableResponseCompleteNotifications}
                            onChange={handleEnableResponseCompleteNotificationsToggle}
                            onClick={(e) => e.stopPropagation()}
                            style={{ cursor: 'pointer', margin: 0 }}
                        />
                    }
                />
            </SettingsGroup>

            <SectionLabel>{uiText("File Access", "文件访问")}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("Access Remote Files", "访问远程文件")}
                    description={uiText("Download files from Zotero storage or WebDAV when they are not on this computer. Snapshots, EPUBs, and files Zotero has not marked for download are saved to your Zotero storage, as when you open them in Zotero.", "当文件不在本机时，从 Zotero 存储或 WebDAV 下载文件。快照、EPUB 以及 Zotero 未标记为下载的文件会保存到你的 Zotero 存储中，就像在 Zotero 中打开它们一样。")}
                    onClick={handleAccessRemoteFilesToggle}
                    tooltip={uiText("When enabled, Beaver downloads files it needs to read from Zotero storage or WebDAV. PDFs are read without saving them. Snapshots, EPUBs, and files Zotero has not marked for download are saved to your Zotero storage, as when you open them in Zotero, if file syncing is on for their library. Disable this if you experience slow responses or don't want remote file downloads.", "启用后，Beaver 会从 Zotero 存储或 WebDAV 下载需要读取的文件。PDF 读取后不会保存。如果对应文献库开启了文件同步，快照、EPUB 以及 Zotero 未标记为下载的文件会保存到你的 Zotero 存储中，就像在 Zotero 中打开它们一样。如果响应变慢或你不希望下载远程文件，请关闭此选项。")}
                    control={
                        <input
                            type="checkbox"
                            checked={accessRemoteFiles}
                            onChange={handleAccessRemoteFilesToggle}
                            onClick={(e) => e.stopPropagation()}
                            style={{ cursor: 'pointer', margin: 0 }}
                        />
                    }
                />
            </SettingsGroup>
        </>
    );
};

export default PermissionsSection;
