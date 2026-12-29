import { uiText } from '../../src/utils/uiText';
import { store } from '../store';
import { addPopupMessageAtom } from './popupMessageUtils';
import { tryGetWindowRuntime } from '../runtime/windowRuntime';

/** Report an activation failure only to the live renderer that initiated it. */
export function notifyNavigationUnavailable(target: Window): void {
    const runtime = tryGetWindowRuntime();
    if (!runtime || runtime.contextWindow !== target || target.closed) return;
    store.set(addPopupMessageAtom, {
        id: 'navigation-window-unavailable',
        type: 'warning',
        title: uiText('Could not open this item', "无法打开此条目"),
        text: uiText('Bring this Zotero window to the front, then try again.', "请将此 Zotero 窗口置于前台后重试。"),
    });
}
