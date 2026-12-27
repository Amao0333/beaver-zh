import React from 'react';
import { useAtomValue } from 'jotai';
import { Icon, AlertIcon } from '../icons/icons';
import { PaymentPastDueNotice, paymentPastDueNoticeAtom } from '../../atoms/profile';
import { useFixPayment } from '../../hooks/useFixPayment';
import BillingNoticeCard from './BillingNoticeCard';
import { uiText } from '../../../src/utils/uiText';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days of plan credits left in a grace notice (at least 1 while it runs), or 0 once it ended. */
function graceDaysLeft(notice: PaymentPastDueNotice, now: number): number {
    if (notice.kind !== 'grace') return 0;
    return Math.max(0, Math.ceil((Date.parse(notice.endsAt) - now) / DAY_MS));
}

const moreDays = (days: number): [string, string] =>
    days === 1 ? [`${days} more day`, '1 天'] : [`${days} more days`, `${days} 天`];

/** The sentence after "Payment failed." in the home card and the billing settings. */
export function paymentPastDueDetail(notice: PaymentPastDueNotice, now = Date.now()): string {
    const days = graceDaysLeft(notice, now);
    if (days > 0) {
        const [enDays, zhDays] = moreDays(days);
        return uiText(
            `Your plan credits stay available for ${enDays}.`,
            `你的套餐点数还可继续使用 ${zhDays}。`,
        );
    }
    if (notice.kind === 'pending') return uiText('Update your payment method to keep your plan.', '请更新付款方式以保留你的套餐。');
    return uiText('Your plan credits are paused until your payment goes through.', '你的套餐点数将暂停，直至付款成功。');
}

/**
 * The line under the chat composer. Short enough to stay on one row next to
 * "Update payment"; the home card carries the countdown.
 */
function paymentPastDueShort(notice: PaymentPastDueNotice, now: number): string {
    return notice.kind === 'paused' || (notice.kind === 'grace' && graceDaysLeft(notice, now) === 0)
        ? uiText('Your plan is paused', '你的套餐已暂停')
        : uiText('Your payment failed', '你的付款失败');
}

/**
 * Home-screen card while a subscription payment is failing. It cannot be
 * dismissed: it only shows until the payment goes through or the subscription
 * ends. Its button opens the open invoice's payment page.
 */
const PaymentPastDueBanner: React.FC = () => {
    const notice = useAtomValue(paymentPastDueNoticeAtom);
    const { fixPayment, isLoading, error } = useFixPayment();
    if (!notice) return null;

    return (
        <BillingNoticeCard
            tone="error"
            title={uiText('Payment failed.', '付款失败。')}
            detail={error ?? paymentPastDueDetail(notice)}
            actionLabel={uiText('Update payment', '更新付款方式')}
            onAction={fixPayment}
            loading={isLoading}
        />
    );
};

/**
 * One line under the chat composer while a subscription payment is failing,
 * in the slot of the low-credit info bar. Clicking it opens the payment page.
 */
export const PaymentPastDueLine: React.FC<{ notice: PaymentPastDueNotice }> = ({ notice }) => {
    const { fixPayment, isLoading, error } = useFixPayment();
    return (
        <button
            type="button"
            className="credit-info-bar display-flex flex-row items-center gap-1 cursor-pointer w-full text-left"
            style={{ border: 0 }}
            onClick={fixPayment}
            disabled={isLoading}
        >
            <Icon icon={AlertIcon} className="font-color-red scale-90 flex-none" />
            <span className="font-color-red text-xs flex-1 min-w-0 truncate">
                {error ?? paymentPastDueShort(notice, Date.now())}
            </span>
            <span className="font-color-red text-xs font-medium flex-none" style={{ textDecoration: 'underline' }}>
                {uiText('Update payment', '更新付款方式')}
            </span>
        </button>
    );
};

export default PaymentPastDueBanner;
