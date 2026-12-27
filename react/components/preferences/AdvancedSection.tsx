import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Button from "@beaver/agent-ui/primitives/Button";
import {SettingsGroup, SettingsRow, DocLink} from "./components/SettingsElements";
import { dataProviderEnabledAtom, mcpServerEnabledAtom, mcpWriteToolsEnabledAtom } from "../../atoms/ui";
import { useAtom, useSetAtom } from "jotai";
import { currentMessageExternalFilesAtom } from "../../atoms/messageComposition";
import { ensureMcpBridgeScript } from "../../hooks/useMcpServer";
import { copyToClipboard } from "../../utils/clipboard";
import { logger } from "@beaver/agent-core/platform/logger";
import { setPref } from "../../../src/utils/prefs";
import { uiText } from "../../../src/utils/uiText";
import { TickIcon, CopyIcon } from "../icons/icons";
import CustomInstructionsSection from "./CustomInstructionsSection";
import LocalDocumentCacheRow from "./LocalDocumentCacheRow";
import RebuildSearchIndexRow from "./RebuildSearchIndexRow";
import {
    deleteAllExternalFiles,
    getExternalFilesStats,
    revealExternalFilesDir,
} from "../../../src/services/externalFiles";

/** "3 files, 12.4 MB" style summary for the external files row. */
function formatStorageStats(count: number, totalBytes: number): string {
    const files = count === 1 ? uiText(`${count} file`, `${count} 个文件`) : uiText(`${count} files`, `${count} 个文件`);
    if (totalBytes <= 0) return files;
    const mb = totalBytes / 1024 / 1024;
    const size = mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(totalBytes / 1024))} KB`;
    return `${files}${uiText(', ', '，')}${size}`;
}


const AdvancedSection: React.FC = () => {
    const surfaceWindow = useSurfaceWindow();

    // --- Storage: external files + document cache ---
    const setCurrentMessageExternalFiles = useSetAtom(currentMessageExternalFilesAtom);
    const [externalFileStats, setExternalFileStats] = useState<{ count: number; totalBytes: number } | null>(null);
    const [isDeletingExternalFiles, setIsDeletingExternalFiles] = useState(false);

    const refreshExternalFileStats = useCallback(async () => {
        try {
            setExternalFileStats(await getExternalFilesStats());
        } catch (error) {
            logger(`AdvancedSection: failed to load external file stats: ${error}`, 1);
            setExternalFileStats(null);
        }
    }, []);

    useEffect(() => {
        refreshExternalFileStats();
    }, [refreshExternalFileStats]);

    const handleShowExternalFilesFolder = useCallback(() => {
        revealExternalFilesDir().catch((error) => {
            logger(`AdvancedSection: failed to reveal external files folder: ${error}`, 1);
        });
    }, []);

    const handleDeleteAllExternalFiles = useCallback(async () => {
        const stats = externalFileStats ?? { count: 0, totalBytes: 0 };
        const buttonIndex = Zotero.Prompt.confirm({
            window: surfaceWindow,
            title: uiText('Delete External Files?', '删除外部文件？'),
            text:
                (uiText(`Delete ${formatStorageStats(stats.count, stats.totalBytes)} attached to past chats?`, `删除过去对话中附加的 ${formatStorageStats(stats.count, stats.totalBytes)}？`)) +
                '\n\n' +
                uiText('Beaver will no longer be able to read these files in past conversations. Files can be re-attached at any time.', 'Beaver 将无法在过去对话中读取这些文件。你可以随时重新附加文件。'),
            button0: uiText('Delete', '删除'),
            // Cancel at button1 so Escape/dialog-close routes here.
            button1: Zotero.Prompt.BUTTON_TITLE_CANCEL,
            defaultButton: 1,
        });
        if (buttonIndex !== 0) return;
        setIsDeletingExternalFiles(true);
        try {
            await deleteAllExternalFiles();
            // Pending input-area chips reference the deleted copies.
            setCurrentMessageExternalFiles([]);
        } catch (error) {
            logger(`AdvancedSection: failed to delete external files: ${error}`, 1);
        } finally {
            setIsDeletingExternalFiles(false);
            refreshExternalFileStats();
        }
    }, [externalFileStats, refreshExternalFileStats, setCurrentMessageExternalFiles]);

    // --- Atoms: MCP Server enabled ---
    const [mcpServerEnabled, setMcpServerEnabled] = useAtom(mcpServerEnabledAtom);
    const [mcpWriteToolsEnabled, setMcpWriteToolsEnabled] = useAtom(mcpWriteToolsEnabledAtom);
    const [mcpCopied, setMcpCopied] = useState(false);
    const [mcpHttpCopied, setMcpHttpCopied] = useState(false);

    // --- MCP Server port ---
    const mcpServerPort = useMemo(() => {
        try {
            return Zotero.Prefs.get('httpServer.port') || 23119;
        } catch {
            return 23119;
        }
    }, []);

    // --- Copy MCP config for HTTP clients ---
    const handleCopyMcpConfig = useCallback(async () => {
        try {
            const scriptPath = await ensureMcpBridgeScript();
            const serverConfig: any = {
                command: "node",
                args: [scriptPath],
            };
            if (mcpServerPort !== 23119) {
                serverConfig.args.push(String(mcpServerPort));
            }
            const config = JSON.stringify({
                mcpServers: {
                    "beaver-zotero": serverConfig,
                }
            }, null, 2);
            await copyToClipboard(config);
            setMcpCopied(true);
            setTimeout(() => setMcpCopied(false), 2000);
        } catch (err: any) {
            logger(`Failed to copy MCP config: ${err?.message}`, 1);
        }
    }, [mcpServerPort]);

    const mcpEndpointUrl = `http://localhost:${mcpServerPort}/beaver/mcp`;

    // --- Copy MCP config for HTTPS-only clients ---
    const handleCopyMcpHttpConfig = useCallback(async () => {
        const config = JSON.stringify({
            mcpServers: {
                "beaver-zotero": {
                    type: "http",
                    url: mcpEndpointUrl
                }
            }
        }, null, 2);
        await copyToClipboard(config);
        setMcpHttpCopied(true);
        setTimeout(() => setMcpHttpCopied(false), 2000);
    }, [mcpEndpointUrl]);

    // --- Toggle MCP server enabled ---
    const handleMcpServerToggle = useCallback(() => {
        const newValue = !mcpServerEnabled;
        setPref('mcpServerEnabled', newValue);
        setMcpServerEnabled(newValue);
    }, [mcpServerEnabled, setMcpServerEnabled]);

    const handleMcpWriteToolsToggle = useCallback(() => {
        const newValue = !mcpWriteToolsEnabled;
        setPref('mcpCreateNoteToolEnabled', newValue);
        setMcpWriteToolsEnabled(newValue);
    }, [mcpWriteToolsEnabled, setMcpWriteToolsEnabled]);

    // --- Data provider (library access for other Beaver clients) ---
    const [dataProviderEnabled, setDataProviderEnabled] = useAtom(dataProviderEnabledAtom);
    const handleDataProviderToggle = useCallback(() => {
        const newValue = !dataProviderEnabled;
        setPref('dataProviderEnabled', newValue);
        setDataProviderEnabled(newValue);
    }, [dataProviderEnabled, setDataProviderEnabled]);

    return (
        <>
            {/* ===== CUSTOM INSTRUCTIONS ===== */}
            <CustomInstructionsSection />

            {/* ===== STORAGE ===== */}
            <div className="display-flex flex-row items-center gap-2" style={{ marginTop: '20px', marginBottom: '6px', paddingLeft: '2px' }}>
                <div className="text-lg font-color-primary font-bold">{uiText("Storage", "存储")}</div>
            </div>
            <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                {uiText("Data Beaver stores on this computer. This data is not deleted automatically including when the plugin is removed.", "Beaver 保存在本机的数据。即使卸载插件，此数据也不会被自动删除。")}
            </div>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("External Files", "外部文件")}
                    description={
                        <>
                            {uiText("Copies of external files you attach to chats.", "你附加到对话的外部文件副本。")}
                            {externalFileStats && externalFileStats.count > 0 && (
                                <span className="display-flex mt-1">
                                    {formatStorageStats(externalFileStats.count, externalFileStats.totalBytes)}
                                </span>
                            )}
                        </>
                    }
                    control={
                        <div className="display-flex flex-row items-center gap-2">
                            <Button
                                variant="outline"
                                onClick={handleDeleteAllExternalFiles}
                                disabled={isDeletingExternalFiles || !externalFileStats || externalFileStats.count === 0}
                                loading={isDeletingExternalFiles}
                                style={{ padding: '4px 6px' }}
                            >
                                {uiText("Delete All…", "全部删除…")}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={handleShowExternalFilesFolder}
                                style={{ padding: '4px 6px' }}
                            >
                                {uiText("Show Folder", "显示文件夹")}
                            </Button>
                        </div>
                    }
                />
                <LocalDocumentCacheRow hasBorder />
            </SettingsGroup>

            {/* ===== TROUBLESHOOTING ===== */}
            <div className="display-flex flex-row items-center gap-2" style={{ marginTop: '20px', marginBottom: '6px', paddingLeft: '2px' }}>
                <div className="text-lg font-color-primary font-bold">{uiText("Troubleshooting", "故障排查")}</div>
            </div>
            <SettingsGroup>
                <RebuildSearchIndexRow />
            </SettingsGroup>

            {/* ===== CONNECTED APPS (DATA PROVIDER) ===== */}
            {process.env.NODE_ENV === 'development' && (
                <>
                    <div className="display-flex flex-row items-center gap-2" style={{ marginTop: '20px', marginBottom: '6px', paddingLeft: '2px' }}>
                        <div className="text-lg font-color-primary font-bold">{uiText("Connected Apps", "关联应用")}</div>
                        <span className="text-xs font-color-secondary px-15 py-05 rounded-md bg-quinary border-quinary">{uiText("Experimental", "实验性")}</span>
                    </div>
                    <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                        {uiText("Lets Beaver in other apps access your Zotero library while Zotero is running.", "让其他应用中的 Beaver 在 Zotero 运行时访问你的 Zotero 文献库。")}
                    </div>
                    <SettingsGroup>
                        <SettingsRow
                            title={uiText("Allow Library Access", "允许访问文献库")}
                            description={uiText("Beaver chats started in connected apps can search and read this Zotero library", "在关联应用中发起的 Beaver 对话可以搜索并读取此 Zotero 文献库")}
                            onClick={handleDataProviderToggle}
                            control={
                                <div className="display-flex flex-row items-center gap-2">
                                    <input
                                        type="checkbox"
                                        aria-label={uiText("Allow Library Access", "允许访问文献库")}
                                        checked={dataProviderEnabled}
                                        onChange={handleDataProviderToggle}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ cursor: 'pointer', margin: 0 }}
                                    />
                                </div>
                            }
                        />
                    </SettingsGroup>
                </>
            )}

            {/* ===== MCP SERVER ===== */}
            <div className="display-flex flex-row items-center gap-2" style={{ marginTop: '20px', marginBottom: '6px', paddingLeft: '2px' }}>
                <div className="text-lg font-color-primary font-bold">{uiText("MCP Server", "MCP 服务器")}</div>
                <span className="text-xs font-color-secondary px-15 py-05 rounded-md bg-quinary border-quinary">{uiText("Experimental", "实验性")}</span>
            </div>
            <div className="text-base font-color-secondary mb-2" style={{ paddingLeft: '2px' }}>
                {uiText("The MCP server lets AI coding tools like Claude Code, Cursor, and Windsurf search and access your Zotero library.", "MCP 服务器让 Claude Code、Cursor 和 Windsurf 等 AI 编程工具能够搜索并访问你的 Zotero 文献库。")}
                {' '}{uiText("See our", "请参阅我们的")} <DocLink path="mcp-server">{uiText("MCP server guide", "MCP 服务器指南")}</DocLink> {uiText("for setup instructions.", "了解设置说明。")}
            </div>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("Enable MCP Server", "启用 MCP 服务器")}
                    description={uiText(`Endpoint at localhost:${mcpServerPort}`, `端点位于 localhost:${mcpServerPort}`)}
                    onClick={handleMcpServerToggle}
                    tooltip={uiText("Expose your Zotero library to MCP-compatible AI tools", "将你的 Zotero 文献库开放给兼容 MCP 的 AI 工具")}
                    control={
                        <div className="display-flex flex-row items-center gap-2">
                            <input
                                type="checkbox"
                                aria-label={uiText("Enable MCP Server", "启用 MCP 服务器")}
                                checked={mcpServerEnabled}
                                onChange={handleMcpServerToggle}
                                onClick={(e) => e.stopPropagation()}
                                style={{ cursor: 'pointer', margin: 0 }}
                            />
                        </div>
                    }
                />
                <SettingsRow
                    title={uiText("Enable Write Tools", "启用写入工具")}
                    description={uiText("Allow MCP clients to create Zotero notes, highlights, and sticky-note annotations. Changing setting requires reloading of the MCP server.", "允许 MCP 客户端创建 Zotero 笔记、高亮和便签批注。更改此设置需要重新加载 MCP 服务器。")}
                    onClick={handleMcpWriteToolsToggle}
                    hasBorder
                    tooltip={uiText("Advertise and allow the MCP tools that write to your library", "公开并允许会写入你文献库的 MCP 工具")}
                    control={
                        <div className="display-flex flex-row items-center gap-2">
                            <input
                                type="checkbox"
                                aria-label={uiText("Enable Write Tools", "启用写入工具")}
                                checked={mcpWriteToolsEnabled}
                                onChange={handleMcpWriteToolsToggle}
                                onClick={(e) => e.stopPropagation()}
                                style={{ cursor: 'pointer', margin: 0 }}
                            />
                        </div>
                    }
                />
                <SettingsRow
                    title={uiText("Config for HTTP Clients", "HTTP 客户端配置")}
                    description={
                        <span className="display-flex flex-col gap-05" style={{ opacity: mcpServerEnabled ? 1 : 0.45 }}>
                            <span>{uiText("For clients that support HTTP directly (e.g., Claude Code, Cursor).", "适用于直接支持 HTTP 的客户端（例如 Claude Code、Cursor）。")}</span>
                            {/* <span style={{ fontFamily: 'monospace', fontSize: '11px' }}>{mcpEndpointUrl}</span> */}
                        </span>
                    }
                    hasBorder
                    disabled={!mcpServerEnabled}
                    control={
                        <Button
                            variant="outline"
                            icon={mcpHttpCopied ? TickIcon : CopyIcon}
                            onClick={handleCopyMcpHttpConfig}
                            disabled={!mcpServerEnabled}
                            style={{ padding: '4px 6px' }}
                        >
                            {mcpHttpCopied ? uiText('Copied', '已复制') : uiText('Copy', '复制')}
                        </Button>
                    }
                />
                <SettingsRow
                    title={uiText("Config for HTTPS-Only Clients", "仅 HTTPS 客户端配置")}
                    description={
                        <span style={{ opacity: mcpServerEnabled ? 1 : 0.45 }}>
                            {uiText("For clients that only connect to HTTPS endpoints (e.g., Claude Desktop). Requires Node.js.", "适用于只能连接 HTTPS 端点的客户端（例如 Claude Desktop）。需要 Node.js。")}
                        </span>
                    }
                    hasBorder
                    disabled={!mcpServerEnabled}
                    control={
                        <Button
                            variant="outline"
                            icon={mcpCopied ? TickIcon : CopyIcon}
                            onClick={handleCopyMcpConfig}
                            disabled={!mcpServerEnabled}
                            style={{ padding: '4px 6px' }}
                        >
                            {mcpCopied ? uiText('Copied', '已复制') : uiText('Copy', '复制')}
                        </Button>
                    }
                />
            </SettingsGroup>
        </>
    );
};

export default AdvancedSection;
