import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { useAtomValue } from 'jotai';
import Button from '@beaver/agent-ui/primitives/Button';
import { SectionLabel, SettingsGroup, SettingsRow } from '../preferences/components/SettingsElements';
import { featureCreditEntriesAtom, featureCreditTotalsAtom, openFeatureCreditTasksAtom } from '../../atoms/featureCredits';
import { SMALL_LIBRARY_THRESHOLD } from '../../atoms/zoteroContext';
import { allLibrariesExcludedAtom } from '../../atoms/profile';
import { useShowFeatureCreditsCard } from '../../hooks/useShowFeatureCreditsCard';

/**
 * "Get to know Beaver" in Plan & Usage: progress on the feature-credit tasks
 * (the actions left to try, and those that wait for a bigger library) and a
 * button that shows their rewards on the chat's home screen again. Gone once
 * every task is done.
 */
const EarnCreditsSection: React.FC = () => {
    const entries = useAtomValue(featureCreditEntriesAtom);
    const totals = useAtomValue(featureCreditTotalsAtom);
    const allLibrariesExcluded = useAtomValue(allLibrariesExcludedAtom);
    const open = useAtomValue(openFeatureCreditTasksAtom);
    // Preferences shares the chat window's store: the tasks show in its chat.
    const showCard = useShowFeatureCreditsCard();

    if (!entries || totals.done >= totals.count) return null;

    const locked = open.filter((task) => task.locked).length;
    const left = open.length - locked;
    const progress = [
        totals.earned > 0
            ? uiText(`You've earned ${totals.earned} of ${totals.total} free credits.`, `已领取 ${totals.earned} 点免费点数，共 ${totals.total} 点。`)
            : uiText(`Try Beaver's actions on the home screen and earn up to ${totals.total} free credits.`, `试用主屏幕上的快捷操作，最多可获得 ${totals.total} 点免费点数。`),
        totals.earned > 0 && left > 0 ? uiText(`${left} ${left === 1 ? 'action' : 'actions'} left to try.`, `还有 ${left} 项快捷操作可试用。`) : '',
        locked > 0 ? uiText(`${locked} more ${locked === 1 ? 'unlocks' : 'unlock'} once your library has ${SMALL_LIBRARY_THRESHOLD} items.`, `文献库达到 ${SMALL_LIBRARY_THRESHOLD} 个条目后还可解锁 ${locked} 项。`) : '',
    ].filter(Boolean).join(' ');

    return (
        <>
            <SectionLabel>{uiText("Get to know Beaver", '了解 Beaver')}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("Earn free credits", '领取免费点数')}
                    description={
                        <span className="font-color-secondary">
                            {allLibrariesExcluded
                                ? uiText('Free credits need a library Beaver can access.', "领取免费点数需要允许 Beaver 访问至少一个文献库。")
                                : progress}
                        </span>
                    }
                    control={
                        <Button
                            variant="outline"
                            onClick={() => void showCard()}
                            disabled={allLibrariesExcluded}
                            style={{ padding: '4px 6px' }}
                        >
                            {uiText("Show on home screen                        ", "在主页显示                        ")}
                        </Button>
                    }
                />
            </SettingsGroup>
        </>
    );
};

export default EarnCreditsSection;
