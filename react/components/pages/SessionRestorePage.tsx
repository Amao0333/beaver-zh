import React, { useState } from "react";
import { useAtomValue } from "jotai";
import { sessionRestoreAtom } from "../../atoms/auth";
import { Spinner } from "../icons/icons";
import Button from "@beaver/agent-ui/primitives/Button";
import ConnectionFailureNotice, { CONNECTION_NOTICE_MIN_ATTEMPT } from "./ConnectionFailureNotice";
import { uiText } from "../../../src/utils/uiText";

/**
 * Rendered by Sidebar while Beaver is still restoring the saved sign-in, in
 * place of the sign-in form: until the restore settles, Beaver does not know
 * whether the user is signed out, and a slow or unreachable server must not
 * look like one.
 *
 * Four states derived from sessionRestoreAtom:
 *  - no restore state yet: spinner + "Connecting…" (the usual, brief case).
 *  - attempt 0: the first restore is taking long; offers to sign in instead.
 *  - offline: waits for the connection; retry and sign-in offered.
 *  - failed attempts: retrying automatically; retry and sign-in offered. After
 *    repeated failures while online, ConnectionFailureNotice replaces it.
 *
 * "Sign in again" only switches to the sign-in form. The saved session is kept
 * until a new sign-in replaces it, so a restore that succeeds meanwhile still
 * signs the user in.
 */
const SessionRestorePage: React.FC = () => {
    const restore = useAtomValue(sessionRestoreAtom);
    const [retrying, setRetrying] = useState(false);

    const failed = !!restore && restore.attempt > 0;
    const offline = !!restore?.offline;
    const showConnectionNotice = failed && !offline && restore.attempt >= CONNECTION_NOTICE_MIN_ATTEMPT;

    const heading = !restore
        ? uiText("Connecting…", '正在连接…')
        : offline
            ? uiText("You're offline", '你已离线')
            : failed
                ? uiText("Reconnecting…", '正在重新连接…')
                : uiText("Still connecting…", '仍在连接…');

    const subtext = !restore
        ? uiText("Restoring your Beaver session…", '正在恢复你的 Beaver 会话…')
        : offline
            ? failed
                ? uiText("You're still signed in. Beaver will reconnect automatically when your connection returns.", '你仍处于登录状态。网络恢复后，Beaver 会自动重新连接。')
                : uiText("Beaver will reconnect automatically when your connection returns.", '网络恢复后，Beaver 会自动重新连接。')
            : failed
                ? restore.attempt >= 2
                    ? uiText(`You're still signed in, but Beaver can't reach its server right now. Trying again… (attempt ${restore.attempt})`, `你仍处于登录状态，但 Beaver 目前无法连接到服务器。正在重试…（第 ${restore.attempt} 次）`)
                    : uiText("You're still signed in, but Beaver can't reach its server right now. Trying again automatically.", '你仍处于登录状态，但 Beaver 目前无法连接到服务器。正在自动重试。')
                : uiText("Restoring your session is taking longer than usual.", '恢复会话的时间比平时更长。');

    const handleRetry = async () => {
        setRetrying(true);
        try {
            await Zotero.Beaver?.account?.retrySessionRestore();
        } finally {
            setRetrying(false);
        }
    };

    if (showConnectionNotice) {
        return (
            <div id="session-restore-page" className="display-flex flex-col flex-1 min-h-0 min-w-0">
                <ConnectionFailureNotice
                    message={restore.message}
                    signedIn
                    actions={
                        <>
                            <Button
                                variant="solid"
                                loading={retrying}
                                disabled={retrying}
                                onClick={() => void handleRetry()}
                            >
                                {uiText('Try again', '重试')}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => Zotero.Beaver?.account?.abandonSessionRestore()}
                            >
                                {uiText('Sign in again', '重新登录')}
                            </Button>
                        </>
                    }
                />
            </div>
        );
    }

    return (
        <div
            id="session-restore-page"
            className="display-flex flex-col flex-1 min-h-0 min-w-0 items-center justify-center p-4"
        >
            <div className="display-flex flex-col items-center gap-3 text-center webapp-max-w-md">
                <Spinner size={22} />
                <div className="font-color-primary font-semibold">{heading}</div>
                <div className="font-color-secondary">{subtext}</div>
                {restore && (
                    <div className="display-flex flex-col items-center gap-2 mt-2">
                        {failed && (
                            <Button
                                variant="outline"
                                loading={retrying}
                                disabled={retrying}
                                onClick={() => void handleRetry()}
                            >
                                {uiText('Try again', '重试')}
                            </Button>
                        )}
                        <a
                            href="#"
                            className="text-link"
                            onClick={(e) => {
                                e.preventDefault();
                                Zotero.Beaver?.account?.abandonSessionRestore();
                            }}
                        >
                            {uiText('Sign in again', '重新登录')}
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SessionRestorePage;
