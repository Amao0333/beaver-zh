import { uiText } from '../../src/utils/uiText';
/**
 * What the primary button of a floating release card does for this user.
 *
 * A release's action is written once, for a user who can use the feature. This
 * adapts it to the account: signed out, not set up yet, or (for a feature that
 * needs Plus Tools) on their own model with Plus Tools off or out of credits.
 * The card never offers a button that would lead to a message that cannot run.
 * An action that a feature-credit task teaches opens that task's setup card
 * while the account can still earn it, and the card says what it earns.
 */

import type { VersionUpdateAction } from '../constants/versionUpdateMessages';
import type { PlusToolsAccess } from './plusToolsAccess';

/** The configured action, kept as is when the account can take it. */
export type ResolvedVersionAction =
    | Exclude<VersionUpdateAction, { type: 'stage-action' }>
    /** Open Beaver with the action's /command staged in the chat input, after
     *  turning the Plus Tools preference on when `enablePlusTools`. */
    | { type: 'stage-action'; label: string; actionId: string; enablePlusTools: boolean; note?: string }
    | { type: 'get-credits'; label: string; note: string }
    /** Open Beaver on a new chat with the setup card of this feature-credit task. */
    | { type: 'feature-task'; label: string; key: string; note: string };

const DEFAULT_ACTION: VersionUpdateAction = { type: 'open-beaver', label: uiText('Open Beaver', '打开 Beaver') };

export const PLUS_TOOLS_OFF_NOTE = uiText('With your own API key, this needs Plus Tools. Questions with Plus Tools cost 0.25 Beaver credits each.', '使用自己的 API 密钥时，此功能需要开启 Plus 工具，每次提问消耗 0.25 点 Beaver 点数起。');
export const NO_CREDITS_NOTE = uiText('This uses Beaver credits, and you have none left.', '此操作需要 Beaver 点数，当前没有可用点数。');
export const FEATURE_TASK_LABEL = uiText('Try it for free', '免费试用');

export function resolveVersionUpdateAction(
    action: VersionUpdateAction | undefined,
    access: PlusToolsAccess,
    /** The feature-credit tasks the account can still earn and start: key to credits. */
    earnableFeatureTasks: ReadonlyMap<string, number> = new Map(),
): ResolvedVersionAction {
    const configured = action ?? DEFAULT_ACTION;
    if (configured.type === 'open-url' || configured.type === 'open-beaver') return configured;

    // The quick prompt and a staged action both need a chat. Without one,
    // open Beaver, which shows the screen that resolves it (sign-in,
    // onboarding, ...).
    if (access.status === 'signed-out') return { type: 'open-beaver', label: uiText('Sign in to try', '登录后试用') };
    if (access.status === 'not-ready') return { type: 'open-beaver', label: uiText('Open Beaver', '打开 Beaver') };

    if (configured.type === 'quick-prompt') return configured;

    // The server grants a task's credits before the run's credit check, and
    // its setup card says what else the task needs (the Beaver model for
    // tables), so this comes before the Plus Tools and credit checks.
    const credits = configured.featureTask ? earnableFeatureTasks.get(configured.featureTask) : undefined;
    if (configured.featureTask && credits !== undefined) {
        const note = uiText(`Trying it earns ${credits} free credits.`, `试用即可获得 ${credits} 点免费点数。`);
        return { type: 'feature-task', label: FEATURE_TASK_LABEL, key: configured.featureTask, note };
    }

    const staged = { type: 'stage-action', actionId: configured.actionId } as const;
    if (!configured.requiresPlusTools || access.status === 'ready') {
        return { ...staged, label: configured.label, enablePlusTools: false };
    }
    if (access.status === 'plus-tools-off') {
        return { ...staged, label: uiText('Turn on Plus Tools', '启用 Plus 工具'), enablePlusTools: true, note: PLUS_TOOLS_OFF_NOTE };
    }
    return { type: 'get-credits', label: uiText('Get credits', '获取点数'), note: NO_CREDITS_NOTE };
}
