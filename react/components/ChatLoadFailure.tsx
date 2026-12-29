import { uiText } from '../../src/utils/uiText';
import React from 'react';
import Button from '@beaver/agent-ui/primitives/Button';
import type { ChatLoadError } from '../../src/services/threads/chatLoadError';

/**
 * Shared failure state for chat lists (empty, or retaining previously loaded
 * rows) and for a chat whose history could not be loaded (`subject: 'chat'`).
 */
export default function ChatLoadFailure({ error, retry, loading = false, subject = 'chats' }: {
    error: ChatLoadError;
    retry: () => void;
    loading?: boolean;
    subject?: 'chats' | 'chat';
}) {
    const what = subject === 'chat' ? uiText('this chat', '此对话') : uiText('your chats', '你的对话');
    const title = error.kind === 'offline' ? uiText("You're offline", "网络已断开")
        : error.kind === 'session' ? uiText('Your session was rejected', '登录状态已失效')
        : subject === 'chat' ? uiText("Couldn't load this chat", "无法加载此对话") : uiText("Couldn't load chats", "无法加载对话");
    const message = error.kind === 'offline' ? uiText(`Reconnect to load ${what}.`, `请重新连接网络以加载${what}。`)
        : error.kind === 'session' ? uiText('Try again. If this continues, sign out and sign in again from Beaver settings.', '请重试。如果问题仍然存在，请在 Beaver 设置中退出账号后重新登录。')
        : error.kind === 'transient' ? uiText('The server is temporarily unavailable. Try again shortly.', '服务器暂时不可用，请稍后重试。')
        : uiText(`Something went wrong while loading ${what}. Please try again.`, `加载${what}时出错，请重试。`);
    return (
        <div role="alert" className="display-flex flex-col items-center gap-2 py-3 px-3 text-center">
            <span className="font-color-primary font-semibold text-sm">{title}</span>
            <span className="font-color-tertiary text-sm">{message}</span>
            <Button variant="outline" type="button" onClick={retry} disabled={loading}>{uiText('Try again', '重试')}</Button>
        </div>
    );
}
