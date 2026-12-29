import { uiText } from '../../src/utils/uiText';
import { useState } from 'react';

/** Save the OCR upload consent, tracking the save and its error for the UI. */
export function useOcrConsentUpdate(): {
    saving: boolean;
    error: string | null;
    /** Resolves true once the answer is stored. */
    update: (accepted: boolean) => Promise<boolean>;
} {
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const update = async (accepted: boolean) => {
        if (saving) return false;
        setSaving(true);
        setError(null);
        try {
            await Zotero.Beaver?.account?.updateOcrConsent(accepted);
            return true;
        } catch (err) {
            setError(err instanceof Error ? err.message : uiText('Could not save your choice.', "无法保存所选项。"));
            return false;
        } finally {
            setSaving(false);
        }
    };
    return { saving, error, update };
}
