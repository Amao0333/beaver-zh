import type { BackgroundProcessingStatus } from '../../atoms/backgroundProcessing';
import { uiText } from '../../../src/utils/uiText';

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
    return `${count.toLocaleString()} ${count === 1 ? singular : pluralForm}`;
}

export type StatusTone = 'idle' | 'busy' | 'waiting' | 'error';

export interface StatusSentence {
    tone: StatusTone;
    headline: string;
    caption: string;
    /** Distinct attachments with unfinished work, including subsequent stages. */
    outstanding?: number;
    /** Show Start now: queued work can start without waiting for idle. */
    processNow: boolean;
    /** Disable Start now: a dispatcher blocker, not the idle gate. */
    processNowBlocked?: boolean;
    /** Show Stop: a Start now drain is active and can be cancelled. */
    stopDrain: boolean;
}

export interface StatusSentenceOptions {
    /**
     * The server search index answered and holds every file read so far, so a
     * settled status can promise search is current rather than just finished.
     */
    searchIndexUpToDate?: boolean;
}

/**
 * Caption per dispatcher blocker (`BackgroundExtractor.getDispatchBlocker`).
 * The reasons differ by orders of magnitude in how long they last — a startup
 * pause clears in seconds, an unresolved library scope waits for a sign-in —
 * so each says what is actually being waited on. Unlisted reasons fall back to
 * the generic sentence below.
 */
const BLOCKER_CAPTION: Record<string, string> = {
    startup_delay: uiText('Beaver just started. Processing begins shortly.', 'Beaver 刚刚启动，稍后开始处理。'),
    sync_in_progress: uiText('Zotero is syncing.', 'Zotero 正在同步。'),
    hot_busy: uiText('Beaver is reading a file you asked for.', 'Beaver 正在读取你请求的文件。'),
    library_scope_unknown: uiText('Waiting for your Beaver account to load.', '正在等待你的 Beaver 账号加载。'),
};

function blockerCaption(blocker: string): string {
    return BLOCKER_CAPTION[blocker] ?? uiText('Waiting for Zotero to be ready.', '正在等待 Zotero 准备就绪。');
}

/**
 * Reduce the status snapshot to a short headline and an explanatory caption.
 *
 * Four states: working (with a queue depth), waiting (with the reason), settled,
 * and unreadable. Order matters: an unreadable status wins, then running
 * work, then work queued behind the idle gate or a blocker, then unfinished
 * ledger work, then the settled summary. Files that could not be read or indexed never
 * turn the headline red; the problems list carries them, so a settled
 * headline does not imply every file succeeded.
 *
 * The dispatcher's own gate verdict (`backlogGateOpen`) decides whether queued
 * work counts as running or as waiting; no preference is read here.
 */
export function describeStatus(
    status: BackgroundProcessingStatus,
    options: StatusSentenceOptions = {},
): StatusSentence {
    if (status.updatedAt === null && !status.worker && !status.error) return {
        tone: 'waiting', headline: uiText('Checking status…', '正在检查状态…'),
        caption: uiText('Reading background activity.', '正在读取后台活动。'), processNow: false, stopDrain: false,
    };
    if (status.error) {
        return {
            tone: 'error',
            headline: uiText('Status unavailable', '无法获取状态'),
            caption: uiText('Beaver will try again in a few seconds.', 'Beaver 将在几秒后重试。'),
            processNow: false,
            stopDrain: false,
        };
    }
    const inFlight = status.worker?.inFlight ?? 0;
    const remoteWaiting = status.worker?.remoteWaiting ?? 0;
    const blocker = status.worker?.dispatchBlocker;
    const gateOpen = !blocker && (status.worker?.backlogGateOpen ?? false);
    const runnable = status.worker?.available ?? 0;
    const draining = status.worker?.drainNow === true;
    const { total, readable, unreadable, awaitingOcr, oldestPendingAt } = status.ledger;
    const done = readable + unreadable;
    const remaining = Math.max(0, total - done);
    // The service's pending set includes every required stage and queued reread.
    // Older diagnostic snapshots can lack run progress and use queue depth.
    const deferred = status.worker?.deferred ?? 0;
    const queued = status.worker?.queuedFiles ?? (runnable + deferred);
    const outstanding = status.progress?.pending ?? Math.max(remaining, queued);
    // Stop cancels the drain but never the job already running, so until that
    // job finishes the lane is busy while the gate is shut. Say so, or the
    // click looks ignored for as long as a large PDF takes to read. Lanes that
    // keep running while the user is active are not finishing up, so they
    // read as ordinary progress below.
    const activeInFlight = status.worker?.activeInFlight ?? 0;
    if (inFlight > activeInFlight && !gateOpen && !draining) {
        const waitingAfter = Math.max(0, outstanding - (status.worker?.inFlightFiles ?? inFlight));
        return {
            tone: 'busy',
            headline: uiText('Finishing current file…', '正在完成当前文件…'),
            caption: (waitingAfter > 0 ? uiText(`${plural(waitingAfter, 'file')} waiting. `, `${waitingAfter.toLocaleString()} 个文件等待中。`) : '')
                + uiText('Processing continues when your computer is idle.', '电脑空闲后将继续处理。'),
            outstanding,
            processNow: false,
            stopDrain: false,
        };
    }
    if (inFlight === 0 && remoteWaiting > 0) return {
        tone: 'waiting', headline: uiText('Waiting for OCR…', '正在等待 OCR…'),
        caption: uiText(`${plural(remoteWaiting, 'file')} processing remotely.`, `${remoteWaiting.toLocaleString()} 个文件正在远程处理。`),
        outstanding, processNow: runnable > 0 && !gateOpen && !draining,
        processNowBlocked: Boolean(blocker), stopDrain: draining,
    };
    if (inFlight > 0 || (runnable > 0 && gateOpen)) {
        return {
            tone: 'busy',
            headline: uiText('Processing files…', '正在处理文件…'),
            // A job can finish between the lane read and the queue read, which
            // leaves a running lane with nothing left to count.
            caption: inFlight === 0
                ? uiText('Starting…', '正在开始…')
                : outstanding > 0
                    ? uiText(`${plural(outstanding, 'file')} remaining`, `剩余 ${outstanding.toLocaleString()} 个文件`)
                    : uiText('Reading text from your files.', '正在从你的文件中读取文本。'),
            outstanding,
            // Only lanes that run while the user is active can be busy behind a
            // shut gate here, so starting the rest must stay one click away.
            processNow: runnable > 0 && !gateOpen && !draining,
            processNowBlocked: Boolean(blocker),
            stopDrain: draining,
        };
    }
    if (status.progress?.discovering) return {
        tone: 'busy', headline: uiText('Checking for additional files…', '正在检查其他文件…'),
        caption: uiText('Beaver is checking your libraries for files to process.', 'Beaver 正在检查你的文献库中需要处理的文件。'),
        processNow: false, stopDrain: draining,
    };
    const waiting = outstanding > 0
        ? uiText(`${plural(outstanding, 'file')} waiting`, `${outstanding.toLocaleString()} 个文件等待中`)
        : uiText('Waiting to start', '等待开始');
    if (runnable > 0) {
        return {
            tone: 'waiting',
            headline: waiting,
            caption: blocker
                ? blockerCaption(blocker)
                : uiText('Starts after about 30 seconds without keyboard or mouse activity on your computer.', '当你的电脑约 30 秒没有键盘或鼠标操作后开始。'),
            processNow: !draining,
            processNowBlocked: Boolean(blocker),
            stopDrain: draining,
        };
    }
    const settled = options.searchIndexUpToDate === true
        ? uiText('Full-text search is up to date', '全文搜索已是最新')
        : uiText('Processing finished', '处理完成');
    if (deferred > 0) {
        return {
            tone: 'waiting',
            headline: waiting,
            caption: uiText('Some files are processing remotely or waiting to retry.', '部分文件正在远程处理或等待重试。'),
            processNow: false,
            stopDrain: draining,
        };
    }
    // A reconcile pass may not have queued every unfinished ledger stage yet.
    if (status.progress ? outstanding > 0 : remaining > 0 || awaitingOcr > 0 || oldestPendingAt !== null) {
        return {
            tone: 'waiting',
            headline: waiting,
            caption: uiText('Beaver picks up unfinished files automatically.', 'Beaver 会自动继续处理尚未完成的文件。'),
            processNow: !draining,
            processNowBlocked: Boolean(blocker),
            stopDrain: draining,
        };
    }
    if (total === 0) {
        return {
            tone: 'idle',
            headline: settled,
            caption: uiText('No files to process yet. Beaver checks your libraries for new files automatically.', '暂无可处理的文件。Beaver 会自动检查你的文献库中的新文件。'),
            processNow: false,
            stopDrain: false,
        };
    }
    return {
        tone: 'idle',
        headline: settled,
        caption: uiText('Beaver processes new and changed files automatically.', 'Beaver 会自动处理新增和更改的文件。'),
        processNow: false,
        stopDrain: false,
    };
}
