import { uiText } from '../../src/utils/uiText';
import { convertUTCToLocal } from './dateUtils';

/**
 * Compact relative time: "now", "3m", "2h", "1d", "2w", "3mo"
 */
export function formatCompactTime(utcDateString: string): string {
    const localDate = convertUTCToLocal(utcDateString);
    const diffMs = Date.now() - localDate.getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    const diffHours = Math.floor(diffMs / 3_600_000);
    const diffDays = Math.floor(diffMs / 86_400_000);
    const diffWeeks = Math.floor(diffDays / 7);

    if (diffMin < 1) return uiText('now', '刚刚');
    if (diffMin < 60) return uiText(`${diffMin}m`, `${diffMin} 分钟前`);
    if (diffHours < 24) return uiText(`${diffHours}h`, `${diffHours} 小时前`);
    if (diffDays < 7) return uiText(`${diffDays}d`, `${diffDays} 天前`);
    if (diffWeeks < 5) return uiText(`${diffWeeks}w`, `${diffWeeks} 周前`);
    return uiText(`${Math.floor(diffDays / 30)}mo`, `${Math.floor(diffDays / 30)} 个月前`);
}
