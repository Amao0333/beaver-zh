import { uiLocale } from '../../src/utils/uiText';
import { zhCN } from 'date-fns/locale/zh-CN';
import { formatDistanceToNow } from 'date-fns';
import { convertUTCToLocal } from './dateUtils';

export function formatTimeAgo(utcDateString: string): string {
    const localDate = convertUTCToLocal(utcDateString);
    return formatDistanceToNow(localDate, { addSuffix: true, locale: uiLocale === 'zh-CN' ? zhCN : undefined });
}
