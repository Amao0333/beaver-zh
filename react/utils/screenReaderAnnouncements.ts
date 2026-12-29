import { uiText } from '../../src/utils/uiText';
import { AgentRun, TextPart, isRunFinished } from '@beaver/agent-core/agents/types';
import { isRenderableMessage } from '@beaver/agent-core/agents/messageVisibility';

const MAX_RESPONSE_ANNOUNCEMENT_CHARS = 4000;

function decodeBasicHtmlEntities(text: string): string {
    return text
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&#x27;/g, "'");
}

/**
 * Convert assistant markdown-ish content into text suitable for a live region.
 */
export function toScreenReaderText(text: string): string {
    return decodeBasicHtmlEntities(text)
        // Legacy `<note>` sections in older threads: announce the title, keep the body.
        .replace(/<note\s+[^>]*title=["']([^"']+)["'][^>]*>/gi, '\n$1\n')
        .replace(/<\/note>/gi, '\n')
        .replace(/<citation\b[^>]*\/?>/gi, '')
        .replace(/<\/citation>/gi, '')
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/```[\s\S]*?```/g, (match) => match.replace(/```[^\n]*\n?/g, '').replace(/```/g, ''))
        .replace(/`([^`]+)`/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^>\s?/gm, '')
        .replace(/^[ \t]*[-*+]\s+/gm, '')
        .replace(/^[ \t]*\d+\.\s+/gm, '')
        .replace(/[*_~]{1,3}/g, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Extract the assistant's visible text response from a run.
 */
export function extractAssistantResponseText(run: AgentRun): string {
    const textParts: string[] = [];

    for (const message of run.model_messages) {
        // Announced content is user-facing, so the same rule applies here as on
        // screen (see `isRenderableMessage`).
        if (!isRenderableMessage(message)) continue;
        for (const part of message.parts) {
            if (part.part_kind === 'text') {
                textParts.push((part as TextPart).content);
            }
        }
    }

    return toScreenReaderText(textParts.filter(Boolean).join('\n\n'));
}

function countWords(text: string): number {
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
}

/**
 * Build the final announcement for a run when it leaves the active state.
 */
export function buildRunCompletionAnnouncement(run: AgentRun): string | null {
    if (isRunFinished(run)) {
        const responseText = extractAssistantResponseText(run);
        if (!responseText) {
            return uiText('Response complete.', "回复完成。");
        }
        if (responseText.length > MAX_RESPONSE_ANNOUNCEMENT_CHARS) {
            return uiText(`Response complete. Beaver wrote about ${countWords(responseText)} words. Navigate to the latest message to read it.`, `回复完成。Beaver 生成了约 ${countWords(responseText)} 个词，可前往最新消息阅读。`);
        }
        return uiText(`Beaver response: ${responseText}`, `Beaver 回复：${responseText}`);
    }

    if (run.status === 'error') {
        const message = run.error?.message ? toScreenReaderText(run.error.message) : uiText('Unknown error.', "未知错误。");
        const punctuatedMessage = /[.!?]$/.test(message) ? message : `${message}.`;
        return uiText(`Beaver response failed: ${punctuatedMessage} Press Tab or Enter to move to error actions, or Escape to message Beaver.`, `Beaver 回复失败：${punctuatedMessage} 按 Tab 或回车键选择错误处理操作，按 Esc 返回消息。`);
    }

    if (run.status === 'canceled') {
        return uiText('Response canceled.', "回复已取消。");
    }

    return null;
}
