import { uiText } from '../../src/utils/uiText';
import React, { useEffect } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import {
    accountGenerationAtom,
    cloudBetaAtom,
    cloudConsentAtom,
    cloudProductNameAtom,
    hasSearchIndexAccessAtom,
} from '../atoms/profile';
import { addFloatingPopupMessageAtom, removeFloatingPopupMessageAtom } from '../atoms/floatingPopup';
import BackgroundProcessingWelcomeContent from '../components/ui/popup/BackgroundProcessingWelcomeContent';

const POPUP_ID = 'background-processing-welcome';

export function useBackgroundProcessingWelcome(): void {
    const hasSearch = useAtomValue(hasSearchIndexAccessAtom);
    const productName = useAtomValue(cloudProductNameAtom);
    const beta = useAtomValue(cloudBetaAtom);
    const addPopup = useSetAtom(addFloatingPopupMessageAtom);
    const removePopup = useSetAtom(removeFloatingPopupMessageAtom);
    const consent = useAtomValue(cloudConsentAtom);
    const generation = useAtomValue(accountGenerationAtom);

    useEffect(() => {
        if (!hasSearch || consent !== 'pending') {
            removePopup(POPUP_ID);
            return;
        }
        if (!Zotero.Beaver.background?.claimNotification('cloud-preparation-consent')) return;
        addPopup({
            id: POPUP_ID,
            type: 'cloud_consent',
            title: uiText(`Welcome to ${productName}`, `欢迎使用 ${productName}`),
            expire: false,
            cancelable: false,
            customContent: (
                <BackgroundProcessingWelcomeContent
                    messageId={POPUP_ID}
                    productName={productName}
                    beta={beta}
                    generation={generation}
                />
            ),
        });
    }, [addPopup, removePopup, hasSearch, productName, beta, consent, generation]);
}
