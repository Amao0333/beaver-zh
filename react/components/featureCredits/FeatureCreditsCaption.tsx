import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import IconButton from '@beaver/agent-ui/primitives/IconButton';
import { CancelIcon } from '../icons/icons';
import { featureCreditRewardsAtom, featureCreditsCardDismissedAtom } from '../../atoms/featureCredits';
import { completeCreditsFirstRunAtom } from '../../atoms/firstRun';
import { SMALL_LIBRARY_THRESHOLD } from '../../atoms/zoteroContext';
import FeatureCreditBadge from './FeatureCreditBadge';

/**
 * A small card under the home screen's action buttons: a slogan, a line that
 * explains their reward badges, and a × in its corner that hides them. Hiding
 * it hides the badges too (Plan & Usage brings them back, as the ×'s tooltip
 * says) and ends a feature-credits first run. Renders nothing while no button
 * has a reward.
 */
const FeatureCreditsCaption: React.FC = () => {
    const rewards = useAtomValue(featureCreditRewardsAtom);
    const setDismissed = useSetAtom(featureCreditsCardDismissedAtom);
    const completeCreditsFirstRun = useSetAtom(completeCreditsFirstRunAtom);
    if (rewards.size === 0) return null;

    const available = [...rewards.values()].filter((reward) => !reward.locked);
    const someLocked = available.length > 0 && available.length < rewards.size;
    // What each button earns, when they all earn the same.
    const amounts = new Set(available.map((reward) => reward.task.credits));
    const perTask = amounts.size === 1 ? [...amounts][0] : null;

    const dismiss = () => {
        setDismissed(true);
        void completeCreditsFirstRun('dismiss');
    };

    return (
        <div className="feature-credits-caption">
            <p className="feature-credits-caption-title">{uiText("Get to know Beaver: earn free credits", '体验 Beaver，领取免费点数')}</p>
            <p className="feature-credits-caption-text">
                {available.length === 0 ? (
                    uiText(`Marked actions earn credits once your library has ${SMALL_LIBRARY_THRESHOLD} items`, `文献库达到 ${SMALL_LIBRARY_THRESHOLD} 个条目后，试用带标记的操作即可获得点数`)
                ) : (
                    <>
                        {perTask !== null ? <FeatureCreditBadge credits={perTask} /> : uiText('Credits', '奖励点数')}
                        {' '}{uiText("on your first try of each marked action", '首次试用每个带标记的操作均可获得')} {someLocked && uiText(`. Outlined ones unlock at ${SMALL_LIBRARY_THRESHOLD} items`, `。文献库达到 ${SMALL_LIBRARY_THRESHOLD} 个条目后可解锁空心标记的操作`)}
                    </>
                )}
            </p>
            <IconButton
                icon={CancelIcon}
                variant="ghost-tertiary"
                className="feature-credits-caption-dismiss"
                ariaLabel={uiText("Hide free credits", '隐藏免费点数')}
                title={uiText("Hide free credits. Show them again in Preferences › Plan & Usage.", '隐藏免费点数。可在「设置 → 套餐与用量」中恢复显示。')}
                onClick={dismiss}
            />
        </div>
    );
};

export default FeatureCreditsCaption;
