import { useSurfaceWindow } from '../../runtime/SurfaceWindowContext';
import React, { useCallback, useEffect, useState } from "react";
import Button from "@beaver/agent-ui/primitives/Button";
import { isImeKeyEvent } from "@beaver/agent-ui/primitives/ime";
import {SettingsGroup, SettingsRow, SectionLabel, DocLink} from "./components/SettingsElements";
import { CreditPricing } from './CreditPricing';
import EarnCreditsSection from "../featureCredits/EarnCreditsSection";
import { Spinner } from '../icons/icons';
import { activePreferencePageTabAtom } from "../../atoms/ui";
import { userAtom } from "../../atoms/auth";
import { creditBreakdownAtom, creditPlanAtom, hasCreditPlanAtom, isCreditPlanPastDueAtom, paymentPastDueNoticeAtom, profileBalanceAtom } from "../../atoms/profile";
import { useAtomValue, useSetAtom } from "jotai";
import { useBilling } from "../../hooks/useBilling";
import { paymentPastDueDetail } from "../billing/PaymentPastDueBanner";
import { accountService, ScheduledChange, PlanInfo } from "@beaver/agent-core/transport/clients/accountService";
import { CreditBreakdown, ProfileBalance } from "@beaver/agent-core/types/profile";
import { getPref, setPref } from "../../../src/utils/prefs";
import { uiText } from "../../../src/utils/uiText";
import {
    parseCreditLimitEntry,
    readCreditThreshold,
} from "../../../src/utils/creditThreshold";
import {
    BillingInterval,
    findIntervalCounterpart,
    formatMonthsFree,
    formatPlanTier,
    formatPrice,
    formatTimeRemaining,
    getMonthsFree,
    getPlanChangeOptions,
    isAnnualPlanId,
} from "../../utils/billingPlans";


const getPackPrice = (pack: PlanInfo) => formatPrice(pack.unit_amount, pack.currency);

const OfferCard: React.FC<{
    label: string,
    title: React.ReactNode,
    actionLabel: string,
    onAction: () => void,
    disabled: boolean,
}> = (props) => {
    const { label, title, actionLabel, onAction, disabled } = props;
    return (
        <div
            className="display-flex flex-row items-center"
        >
            <div className="display-flex flex-col" style={{ minWidth: 0 }}>
                <span className="text-base font-color-secondary">
                    {label}
                </span>
                <span className="text-base font-color-primary font-medium">
                    {title}
                </span>
            </div>
            <div className="flex-1" />
            <Button
                variant="outline"
                onClick={onAction}
                disabled={disabled}
                style={{ padding: '4px 6px' }}
            >
                {actionLabel}
            </Button>
        </div>
    );
};

const MonthsFreeBadge: React.FC<{ months: number }> = ({ months }) => (
    <span
        className="text-xs px-15 py-05 rounded-md"
        style={{ color: 'var(--tag-green-primary)', border: '1px solid var(--tag-green-tertiary)', background: 'var(--tag-green-quinary)' }}
    >
        {formatMonthsFree(months)}
    </span>
);

const BillingIntervalToggle: React.FC<{
    value: BillingInterval,
    onChange: (interval: BillingInterval) => void,
    monthsFree: number,
}> = ({ value, onChange, monthsFree }) => (
    <div className="display-flex flex-row items-center gap-3">
        <div
            role="group"
            aria-label={uiText('Billing interval', '计费周期')}
            className="display-flex flex-row items-center gap-1 rounded-md"
            style={{ border: '1px solid var(--beaver-border-default)', background: 'var(--fill-quinary)', padding: '2px' }}
        >
            {(['month', 'year'] as const).map((interval) => (
                <Button
                    key={interval}
                    variant={value === interval ? 'surface' : 'ghost-secondary'}
                    aria-pressed={value === interval}
                    onClick={() => onChange(interval)}
                    style={{ padding: '2px 8px' }}
                >
                    {interval === 'month' ? uiText('Monthly', '按月') : uiText('Yearly', '按年')}
                </Button>
            ))}
        </div>
        {monthsFree > 0 && (
            <span className="text-sm font-color-secondary">
                {uiText(`Get ${formatMonthsFree(monthsFree)} with yearly billing`, `按年计费即享${formatMonthsFree(monthsFree)}`)}
            </span>
        )}
    </div>
);

const ProgressBar: React.FC<{ creditBreakdown: CreditBreakdown, profileBalance: ProfileBalance }> = (props) => {
    const { creditBreakdown, profileBalance } = props;
    // The limit already accounts for billing status, so a plan whose credits are
    // not currently usable reports zero here rather than a pool that cannot be
    // spent. The caller hides the bar in that case.
    const pool = profileBalance.subscriptionCreditLimit;
    const used = Math.min(profileBalance.monthlyCreditsUsed, pool);
    const total = pool || 1;
    const remaining = total - used;
    const usedPct = Math.round((used / total) * 100);
    const barColor = usedPct > 90 ? 'var(--tag-red-primary)' : usedPct > 70 ? 'var(--tag-yellow-primary)' : 'var(--color-accent, var(--fill-primary))';
    return (
        <div style={{ marginTop: '12px' }}>
            <div className="display-flex flex-row items-center gap-3" style={{ marginBottom: '4px' }}>
                <span className="text-base font-color-primary font-medium">{uiText('Plan Credits', '套餐点数')}</span>
                <div className="flex-1" />
                <span className="text-base font-color-primary font-medium">
                    {uiText(`${usedPct}% used`, `已使用 ${usedPct}%`)}
                </span>
            </div>
            <div className="display-flex flex-row items-center">
                <div
                    style={{
                        flex: 1,
                        height: '7px',
                        borderRadius: '4px',
                        background: 'var(--fill-quarternary)',
                        overflow: 'hidden',
                    }}
                >
                    <div
                        style={{
                            width: `${Math.min(100, usedPct)}%`,
                            height: '100%',
                            borderRadius: '4px',
                            background: barColor,
                            transition: 'width 0.3s ease',
                        }}
                    />
                </div>
            </div>
            <div className="display-flex flex-col">
                <div className="text-base font-color-secondary" style={{ marginTop: '4px' }}>
                    {uiText(`${used} / ${total} used`, `已使用 ${used} / ${total}`)}
                </div>
                {creditBreakdown.rolledOverCredits > 0 && (
                    <div className="text-sm font-color-tertiary">
                        {uiText(`Includes ${creditBreakdown.rolledOverCredits} rolled over credits from last period`, `包含从上期结转的 ${creditBreakdown.rolledOverCredits} 点数`)}
                    </div>
                )}
            </div>
        </div>
    );
};

const PlanCards: React.FC<{ plans: PlanInfo[], subscribe: (sku: string) => Promise<void>, buyCredits: (sku: string) => Promise<void>, isBillingLoading: boolean }> = (props) => {
    const { plans, subscribe, buyCredits, isBillingLoading } = props;
    const [billingInterval, setBillingInterval] = useState<BillingInterval>('month');
    const annualPlans = plans.filter(p => p.interval === 'year');
    // Yearly plans are only listed by backends that offer them.
    const interval: BillingInterval = annualPlans.length > 0 ? billingInterval : 'month';
    const subscriptionPlans = plans.filter(p => p.interval === interval);
    const creditPacks = plans.filter(p => !p.interval);
    const maxMonthsFree = Math.max(0, ...annualPlans.map(p => getMonthsFree(p, findIntervalCounterpart(plans, p, 'month'))));
    return (
        <div className="display-flex flex-col gap-3">
            {annualPlans.length > 0 && (
                <BillingIntervalToggle value={interval} onChange={setBillingInterval} monthsFree={maxMonthsFree} />
            )}

            {/* Subscription plan cards (primary) */}
            <div className="display-flex flex-row gap-3">
                {subscriptionPlans.map((plan) => {
                    const isAnnual = plan.interval === 'year';
                    // Yearly plans lead with the monthly equivalent so the two
                    // intervals compare directly; the yearly charge is listed below.
                    const price = formatPrice(isAnnual ? plan.unit_amount / 12 : plan.unit_amount, plan.currency);
                    const monthsFree = isAnnual ? getMonthsFree(plan, findIntervalCounterpart(plans, plan, 'month')) : 0;
                    return (
                        <div
                            key={plan.sku}
                            className="display-flex flex-1 flex-col rounded-card border-card bg-senary p-4"
                        >
                            <div className="display-flex flex-row items-center gap-2 flex-wrap" style={{ marginBottom: '4px' }}>
                                <span className="text-base font-color-primary font-bold">{plan.name}</span>
                                {monthsFree > 0 && <MonthsFreeBadge months={monthsFree} />}
                            </div>
                            {plan.label && (
                                <div className="text-sm font-color-secondary" style={{ marginBottom: '8px', marginTop: '-4px' }}>
                                    {plan.label}
                                </div>
                            )}
                            <div className="text-xl font-color-primary font-bold">
                                {price}<span className="text-sm font-normal font-color-secondary">{uiText('/month', '/月')}</span>
                            </div>
                            <div className="text-sm font-color-secondary">
                                {isAnnual
                                    ? uiText(`${formatPrice(plan.unit_amount, plan.currency)} billed yearly`, `${formatPrice(plan.unit_amount, plan.currency)} 按年计费`)
                                    : uiText(`${formatPrice(plan.unit_amount, plan.currency)} billed monthly`, `${formatPrice(plan.unit_amount, plan.currency)} 按月计费`)}
                            </div>
                            <div className="text-sm font-color-secondary" style={{ marginBottom: '8px' }}>
                                {uiText(`${plan.monthly_credits} credits per month`, `每月 ${plan.monthly_credits} 点数`)}
                            </div>
                            <div className="display-flex flex-col items-start gap-1">
                                <Button
                                    variant={plan.highlight ? 'solid' : 'surface'}
                                    onClick={() => subscribe(plan.sku)}
                                    disabled={isBillingLoading}
                                    style={{ padding: '4px 6px' }}
                                >
                                    {uiText('Subscribe', '订阅')}
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="display-flex flex-row justify-end -mt-1 ml-1">
                <div className="font-color-tertiary text-sm">
                    {uiText('Carry over up to one monthly allowance', '最多可结转一个月的额度')}
                </div>
            </div>

            {/* Credit pack card (secondary) */}
            {creditPacks.length > 0 && 
                <OfferCard
                    label={uiText('Not ready to subscribe?', '暂时不想订阅？')}
                    title={<>{uiText(`Credit Pack: ${creditPacks[0].monthly_credits} credits for ${getPackPrice(creditPacks[0])}`, `点数包：${creditPacks[0].monthly_credits} 点数，${getPackPrice(creditPacks[0])}`)}</>}
                    actionLabel={uiText('Buy Pack', '购买点数包')}
                    onAction={() => buyCredits(creditPacks[0].sku)}
                    disabled={isBillingLoading}
                />
            }
        </div>
    );
};

export const formatPlanName = (plan: string | undefined): string => {
    if (!plan) return '';
    const base = formatPlanTier(plan);
    return isAnnualPlanId(plan) ? uiText(`${base} (Annual)`, `${base}（年付）`) : base;
};

const ScheduledChangeNotice: React.FC<{
    currentPlan: string;
    periodEnd: string | null;
    onManage: () => Promise<unknown>;
    disabled: boolean;
}> = ({ currentPlan, periodEnd, onManage, disabled }) => {
    const surfaceWindow = useSurfaceWindow();
    const [change, setChange] = useState<ScheduledChange | null>(null);
    const [unavailable, setUnavailable] = useState(false);
    useEffect(() => {
        let active = true;
        let generation = 0;
        const load = async () => {
            const request = ++generation;
            try {
                const result = await accountService.getScheduledChange();
                if (active && request === generation) {
                    setChange(result.scheduled_change);
                    setUnavailable(!result.scheduled_change);
                }
            } catch {
                if (active && request === generation) {
                    setChange(null);
                    setUnavailable(true);
                }
            }
        };
        void load();
        const onFocus = () => { void load(); };
        surfaceWindow.addEventListener('focus', onFocus);
        return () => { active = false; surfaceWindow.removeEventListener('focus', onFocus); };
    }, [surfaceWindow]);
    const date = change?.effective_at ?? periodEnd;
    const price = change && new Intl.NumberFormat(undefined, {
        style: 'currency', currency: change.currency,
    }).format(change.unit_amount / 100);
    const intervalLabel = change
        ? (change.interval === 'year' ? uiText('year', '年') : change.interval === 'month' ? uiText('month', '月') : change.interval)
        : '';
    return (
        <div className="text-sm font-color-secondary" role="status">
            {change
                ? uiText(
                    `Your plan changes to ${change.name} at ${price}/${change.interval}`,
                    `你的套餐将变更为 ${change.name}，价格 ${price}/${intervalLabel}`,
                )
                : uiText('Your subscription has a scheduled change', '你的订阅有一项已安排的变更')}
            {date
                ? uiText(` on ${new Date(date).toLocaleDateString()}`, `，自 ${new Date(date).toLocaleDateString()} 起`)
                : uiText(' at the end of the current period', '，于当前周期结束时生效')}.
            {change && uiText(' Price before taxes and discounts.', ' 价格不含税费和折扣。')}{' '}
            {uiText(`Your ${currentPlan} plan continues until then. Undoing this change keeps your current plan and billing interval.`, `在此之前你的 ${currentPlan} 套餐继续有效。撤销此变更将保留当前套餐和计费周期。`)}{' '}
            {unavailable && uiText('Scheduled plan details are unavailable here; review them in billing settings. ', '此处无法查看已安排的套餐详情，请在账单设置中查看。')}
            <Button variant="ghost-secondary" onClick={onManage} disabled={disabled}>
                {uiText('Review or undo the scheduled change', '查看或撤销已安排的变更')}
            </Button>
        </div>
    );
};

const BillingSection: React.FC = () => {
    const setActiveTab = useSetAtom(activePreferencePageTabAtom);
    const user = useAtomValue(userAtom);

    // --- Atoms: Plan and credits ---
    const creditPlan = useAtomValue(creditPlanAtom);
    const creditBreakdown = useAtomValue(creditBreakdownAtom);
    const profileBalance = useAtomValue(profileBalanceAtom);
    const isPastDue = useAtomValue(isCreditPlanPastDueAtom);
    const pastDueNotice = useAtomValue(paymentPastDueNoticeAtom);
    const hasPlan = useAtomValue(hasCreditPlanAtom);
    const { subscribe, buyCredits, manageSubscription, upgradeSubscription, fixPayment, isLoading: isBillingLoading, error: billingError, errorAction: billingErrorAction, plans, plansLoading, plansError, fetchPlans } = useBilling();
    const creditPacks = plans.filter(p => !p.interval);
    // A failed "Buy Credits" click is reported in the Credits section; every
    // other failed action is reported in the plan card.
    const creditsError = hasPlan && billingErrorAction === 'buyCredits' ? billingError : null;
    const planCardError = creditsError ? null : billingError;
    // One control drives both stored values: a number is the limit, an empty
    // field means never ask. `confirmCredits` is what carries "never" — the
    // limit itself keeps its last value so clearing and refilling the field
    // does not lose it.
    const [creditThresholdText, setCreditThresholdText] = useState(() =>
        getPref('confirmCredits') ? String(readCreditThreshold()) : '');

    // The field is edited as free text and only written on commit (blur or
    // Enter): writing per keystroke would store "1" on the way to "10". An
    // empty field is a deliberate "never ask", not an invalid entry. The
    // preference holds an integer, so a number is rounded and capped before it
    // is stored — an out-of-range value would otherwise wrap and be rejected by
    // the server on every run. Anything else snaps back to what is stored.
    const commitCreditThreshold = useCallback(() => {
        const entry = parseCreditLimitEntry(creditThresholdText);
        if (entry.kind === 'never') {
            setPref('confirmCredits', false);
            setCreditThresholdText('');
            return;
        }
        if (entry.kind === 'invalid') {
            setCreditThresholdText(getPref('confirmCredits') ? String(readCreditThreshold()) : '');
            return;
        }
        setPref('creditConfirmThreshold', entry.value);
        setPref('confirmCredits', true);
        setCreditThresholdText(String(entry.value));
    }, [creditThresholdText]);

    const isAnnual = isAnnualPlanId(creditPlan.plan);
    const canChangePlan = hasPlan && !creditPlan.cancelAtPeriodEnd && !creditPlan.pendingDowngrade && !isPastDue;
    const { upgradePlan, yearlyPlan } = canChangePlan
        ? getPlanChangeOptions(plans, creditPlan.plan, creditPlan.monthlyCredits || 0)
        : { upgradePlan: null, yearlyPlan: null };
    const yearlyMonthsFree = yearlyPlan ? getMonthsFree(yearlyPlan, findIntervalCounterpart(plans, yearlyPlan, 'month')) : 0;

    // --- Fetch plans when billing tab is active and user has no plan ---
    useEffect(() => {
        fetchPlans();
    }, [fetchPlans]);

    return (
        <>
            <CreditPricing />

            {/* --- Section 1: Plan Card --- */}
            <div className="display-flex flex-col rounded-card overflow-hidden border-card bg-senary p-5">
                {isPastDue && (
                    <div
                        className="display-flex flex-row items-center gap-3 mb-3 rounded-md"
                        style={{
                            background: 'var(--tag-red-quinary)',
                            border: '1px solid var(--tag-red-quarternary)',
                            padding: '8px 12px',
                        }}
                    >
                        <span className="font-color-red text-sm flex-1 min-w-0">
                            <span className="font-medium">{uiText('Payment failed.', '付款失败。')}</span>{' '}
                            {pastDueNotice
                                ? paymentPastDueDetail(pastDueNotice)
                                : uiText('Update your payment method to keep your subscription.', '请更新付款方式以保留你的订阅。')}
                        </span>
                        {/* The preferences window refreshes the profile on focus, so returning from the payment page clears this. */}
                        <Button
                            variant="error"
                            className="flex-none"
                            onClick={pastDueNotice ? fixPayment : manageSubscription}
                            disabled={isBillingLoading}
                            style={{ padding: '4px 6px', whiteSpace: 'nowrap' }}
                        >
                            {uiText('Update payment', '更新付款方式')}
                        </Button>
                    </div>
                )}

                <div className="text-xs font-color-secondary font-bold" style={{ letterSpacing: '0.05em' }}>
                    {uiText('CURRENT PLAN', '当前套餐')}
                </div>

                {!hasPlan ? (
                    <>
                        <div className="text-2xl font-color-primary font-bold">
                            {uiText('No active plan', '无生效套餐')}
                        </div>
                        <div className="text-base font-color-secondary" style={{ marginBottom: '12px' }}>
                            {uiText('Subscribe to get monthly credits and Plus Tools.', '订阅即可获得每月点数和 Plus Tools。')}
                        </div>

                        {plansLoading && (
                            <div className="display-flex flex-row items-center gap-3" style={{ padding: '12px 0' }}>
                                <Spinner size={16} /> <span className="font-color-secondary text-sm">{uiText('Loading plans...', '正在加载套餐…')}</span>
                            </div>
                        )}

                        {plansError && (
                            <div className="display-flex flex-row items-center gap-3 flex-wrap ml-1 -mt-3" style={{ padding: '12px 0' }}>
                                <span className="font-color-secondary">{plansError}</span>
                                <Button variant="ghost-secondary" onClick={fetchPlans} style={{ padding: '4px 6px' }}>{uiText('Retry', '重试')}</Button>
                            </div>
                        )}

                        {!plansLoading && !plansError && plans.length > 0 && 
                            <PlanCards plans={plans} subscribe={subscribe} buyCredits={buyCredits} isBillingLoading={isBillingLoading} />
                        }
                    </>
                ) : (
                    <div className="display-flex flex-col gap-4">
                        <div className="display-flex flex-row items-center gap-3">
                            <div className="display-flex flex-col">
                                <div className="display-flex flex-row items-center gap-3">
                                    <div className="text-2xl font-color-primary font-bold">
                                        {formatPlanName(creditPlan.plan ?? undefined)}
                                    </div>
                                    {creditPlan.cancelAtPeriodEnd ? (
                                        <span
                                            className="text-xs px-15 py-05 rounded-md"
                                            style={{ color: 'var(--tag-orange-secondary)', border: '1px solid var(--tag-orange-tertiary)', background: 'var(--tag-orange-quinary)' }}
                                        >
                                            {uiText('Cancellation pending', '待取消')}
                                        </span>
                                    ) : creditPlan.pendingDowngrade && (
                                        <span
                                            className="text-xs px-15 py-05 rounded-md"
                                            style={{ color: 'var(--tag-orange-secondary)', border: '1px solid var(--tag-orange-tertiary)', background: 'var(--tag-orange-quinary)' }}
                                        >
                                            {uiText('Plan change scheduled', '已安排套餐变更')}
                                        </span>
                                    )}
                                    {creditPlan.status === 'past_due' && (
                                        <span
                                            className="text-xs px-15 py-05 rounded-md"
                                            style={{ color: 'var(--tag-orange-secondary)', border: '1px solid var(--tag-orange-tertiary)', background: 'var(--tag-orange-quinary)' }}
                                        >
                                            {uiText('Past due', '逾期未付')}
                                        </span>
                                    )}
                                </div>
                                {/* A failed renewal leaves the period end in the past: it is when payment was due. */}
                                {creditPlan.periodEnd && pastDueNotice && pastDueNotice.kind !== 'pending' ? (
                                    <span className="text-sm font-color-secondary">
                                        {uiText(
                                            `Payment due since ${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: isAnnual ? 'numeric' : undefined })}`,
                                            `应付款日期：${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: isAnnual ? 'numeric' : undefined })}`,
                                        )}
                                    </span>
                                ) : creditPlan.periodEnd && !creditPlan.cancelAtPeriodEnd && (
                                    <span className="text-sm font-color-secondary">
                                        {uiText(
                                            `Renews ${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: isAnnual ? 'numeric' : undefined })}`,
                                            `续费日期：${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: isAnnual ? 'numeric' : undefined })}`,
                                        )}
                                        {' '}({formatTimeRemaining(creditPlan.periodEnd, isAnnual)})
                                    </span>
                                )}
                                {creditPlan.cancelAtPeriodEnd && creditPlan.periodEnd && (
                                    <span className="text-base font-color-secondary">
                                        {uiText(
                                            `Your plan ends ${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
                                            `套餐结束日期：${new Date(creditPlan.periodEnd).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
                                        )}
                                        {' '}({formatTimeRemaining(creditPlan.periodEnd, isAnnual, Date.now(), true)})
                                    </span>
                                )}
                            </div>
                            <div className="flex-1" />
                            {upgradePlan && (
                                <Button variant="outline" onClick={() => upgradeSubscription(upgradePlan.sku)} loading={isBillingLoading} style={{ padding: '4px 6px' }}>
                                    {uiText('Upgrade', '升级')}
                                </Button>
                            )}
                            <Button variant="surface-light" onClick={manageSubscription} disabled={isBillingLoading} style={{ padding: '4px 6px' }}>
                                {creditPlan.cancelAtPeriodEnd ? uiText('Reactivate', '重新订阅') : uiText('Manage', '管理')}
                            </Button>
                        </div>

                        {creditPlan.pendingDowngrade && !creditPlan.cancelAtPeriodEnd && (
                            <ScheduledChangeNotice
                                key={`${user?.id}:${creditPlan.plan}:${creditPlan.periodEnd}`}
                                currentPlan={formatPlanName(creditPlan.plan ?? undefined)}
                                periodEnd={creditPlan.periodEnd}
                                onManage={manageSubscription}
                                disabled={isBillingLoading}
                            />
                        )}

                        {/* Progress bar (subscription + rollover credits). Hidden when
                            the plan's credits are not currently usable — an unpaid or
                            lapsed subscription has nothing to meter, and the payment
                            banner above already explains why. */}
                        {profileBalance.subscriptionCreditLimit > 0 && (
                            <ProgressBar creditBreakdown={creditBreakdown} profileBalance={profileBalance} />
                        )}
                        {isAnnual && creditPlan.monthlyResetAt && (
                            <div className="text-base font-color-secondary">
                                {uiText(
                                    `Credits reset every month. Next reset is on ${new Date(creditPlan.monthlyResetAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
                                    `点数每月重置。下次重置日期：${new Date(creditPlan.monthlyResetAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`,
                                )}
                            </div>
                        )}

                        {yearlyPlan && (
                            <OfferCard
                                label={uiText('Billed monthly', '按月计费')}
                                title={<>
                                    {uiText('Switch to yearly:', '切换为按年：')} {formatPrice(yearlyPlan.unit_amount, yearlyPlan.currency)}{uiText('/year', '/年')}
                                    {yearlyMonthsFree > 0 && ` (${formatMonthsFree(yearlyMonthsFree)})`}
                                </>}
                                actionLabel={uiText('Switch to Yearly', '切换为按年')}
                                onAction={() => upgradeSubscription(yearlyPlan.sku)}
                                disabled={isBillingLoading}
                            />
                        )}

                    </div>
                )}

                {planCardError && (
                    <div className="font-color-red text-sm mt-3" role="alert">
                        {planCardError}
                    </div>
                )}
            </div>

            {!hasPlan && (
                <div className="text-sm font-color-secondary ml-1">
                    {uiText('By subscribing or buying credits, you agree to the', '订阅或购买点数即表示你同意')}
                    {' '}
                    <a
                        onClick={() => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/terms`)}
                        href="https://www.beaverapp.ai/terms"
                        className="text-sm text-link cursor-pointer"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {uiText('Terms of Service', '服务条款')}
                    </a>
                    {' '}{uiText('and', '和')}{' '}
                    <a
                        onClick={() => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/privacy`)}
                        href="https://www.beaverapp.ai/privacy"
                        className="text-sm text-link cursor-pointer"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        {uiText('Privacy Policy', '隐私政策')}
                    </a>.
                </div>
            )}

            {/* --- Link to plan details --- */}
            {!hasPlan && (
                <div className="display-flex flex-row ml-1">
                    <div
                        className="text-sm text-link cursor-pointer"
                        onClick={() => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/pricing`)}
                    >
                        {uiText('View plan details', '查看套餐详情')} &rarr;
                    </div>
                </div>
            )}

            {/* --- Section 2: Credits --- */}
            <SectionLabel>{uiText('Credits', '点数')}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText('Extra Credits', '额外点数')}
                    description={
                        (creditBreakdown.purchasedCredits || 0) === 0 && !hasPlan ? (
                            <span className="font-color-secondary">{uiText('No credits remaining', '无剩余点数')}</span>
                        ) : (
                            <span className="font-color-secondary">
                                {uiText('Sign-up bonus, feature rewards and credit packs', '注册奖励、功能奖励和点数包')}
                                {creditBreakdown.purchasedExpiresAt && (creditBreakdown.purchasedCredits || 0) > 0 && (
                                    <>
                                        <br />
                                        {uiText('Expires:', '有效期至：')} {new Date(creditBreakdown.purchasedExpiresAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </>
                                )}
                            </span>
                        )
                    }
                    control={
                        <span className="font-color-primary text-sm font-bold">
                            {(creditBreakdown.purchasedCredits || 0).toLocaleString()}
                        </span>
                    }
                />
                <SettingsRow
                    title={uiText('Total Available', '可用总额')}
                    description={
                        <span className="font-color-secondary">{uiText('Plan credits + Extra Credits', '套餐点数 + 额外点数')}</span>
                    }
                    hasBorder
                    control={
                        <span className="font-color-primary text-sm font-bold">
                            {(creditBreakdown.total || 0).toLocaleString()}
                        </span>
                    }
                />
                {hasPlan && (
                    <SettingsRow
                        className="bg-senary"
                        title={uiText('Get additional credits', '获取更多点数')}
                        description={
                            <span>
                                {creditPacks.length > 0
                                    ? <>{uiText(`Credit Pack: ${creditPacks[0].monthly_credits} credits for ${getPackPrice(creditPacks[0])}`, `点数包：${creditPacks[0].monthly_credits} 点数，${getPackPrice(creditPacks[0])}`)}</>
                                    : plansLoading ? uiText('Loading...', '正在加载…') : ''}
                            </span>
                        }
                        hasBorder
                        control={
                            <Button variant="outline" onClick={() => buyCredits(creditPacks[0]?.sku)} loading={isBillingLoading} disabled={creditPacks.length === 0} style={{ padding: '4px 6px' }}>{uiText('Buy Credits', '购买点数')}</Button>
                        }
                    />
                )}
            </SettingsGroup>
            {creditsError && (
                <div className="font-color-red text-sm ml-1" role="alert">
                    {creditsError}
                </div>
            )}

            <EarnCreditsSection />

            <SectionLabel>{uiText('Credit Limit', '点数上限')}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText('Credit Limit', '点数上限')}
                    description={
                        <>
                            {uiText('Ask before a question uses more than this many credits in total. Leave blank to turn off this check. You still approve batch jobs and table fills separately.', '当一个问题总计使用的点数超过此数值时先询问。留空则关闭此项检查。批量任务和填充表格仍需单独批准。')} <DocLink path="credits">{uiText('Learn more', '了解更多')}</DocLink>
                        </>
                    }
                    control={
                        <input
                            // Text, not a number field. A number field
                            // sanitizes anything it cannot parse to the empty
                            // string, and an empty field here is not a failed
                            // entry but a decision — "never ask". A lone `-` or
                            // `.`, both of which such a field accepts as
                            // keystrokes, would therefore read back as a request
                            // to stop asking, so clicking away part-way through
                            // retyping the limit would switch it off. Text keeps
                            // the entry intact, which is what lets
                            // `parseCreditLimitEntry` tell an unusable one from
                            // an empty one and snap it back.
                            type="text"
                            inputMode="numeric"
                            placeholder={uiText('Never', '从不')}
                            aria-label={uiText('Credit limit', '点数上限')}
                            value={creditThresholdText}
                            onChange={(e) => setCreditThresholdText(e.target.value)}
                            onBlur={commitCreditThreshold}
                            onKeyDown={(e) => {
                                if (!isImeKeyEvent(e.nativeEvent) && e.key === 'Enter') e.currentTarget.blur();
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="py-1 px-2 preference-input preference-input-numeric text-sm font-color-primary"
                            style={{ width: '32px', margin: 0 }}
                        />
                    }
                />
            </SettingsGroup>

            {/* --- Section 4: Cross-links --- */}
            <div className="display-flex flex-col gap-1" style={{ marginTop: '16px', paddingLeft: '2px' }}>
                <span
                    className="text-sm font-color-secondary text-link cursor-pointer"
                    onClick={() => Zotero.launchURL(`${process.env.WEBAPP_BASE_URL}/login${user?.email ? `?email=${encodeURIComponent(user.email)}` : ''}`)}
                >
                    {uiText('Manage account on web', '在网页端管理账户')} &rarr;
                </span>
                <span
                    className="text-sm text-link cursor-pointer"
                    onClick={() => setActiveTab('models')}
                >
                    {uiText('Use your own API key instead? Configure in API Keys', '改用你自己的 API 密钥？前往 API 密钥配置')} &rarr;
                </span>
            </div>
        </>
    );
};

export default BillingSection;
