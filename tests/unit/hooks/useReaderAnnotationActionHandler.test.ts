import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const atoms = vi.hoisted(() => ({
    user: { name: 'user' }, navigation: { name: 'navigation' }, listView: { name: 'listView' },
    hasDraft: { name: 'hasDraft' },
}));

const mocks = vi.hoisted(() => ({
    handler: undefined as any,
    current: true,
    context: null as any,
    items: [] as any[],
    send: vi.fn(),
    add: vi.fn(),
    begin: vi.fn(),
    newThread: vi.fn(),
    dispatch: vi.fn(),
    getPref: vi.fn(),
    hasDraft: false,
    navigation: 0,
}));
vi.mock('jotai', () => ({ useSetAtom: (setter: any) => setter }));
vi.mock('../../../react/atoms/auth', () => ({ userAtom: atoms.user }));
vi.mock('../../../react/atoms/threads', () => ({ newThreadAtom: mocks.newThread }));
vi.mock('../../../react/atoms/threadNavigation', () => ({ threadNavigationSeqAtom: atoms.navigation }));
vi.mock('../../../react/atoms/ui', () => ({ isThreadListViewAtom: atoms.listView }));
vi.mock('../../../react/runtime/windowRuntime', () => ({ tryGetWindowRuntime: () => ({}) }));
vi.mock('../../../react/atoms/messageComposition', () => ({
    addItemsToCurrentMessageItemsAtom: mocks.add,
    hasComposerDraftAtom: atoms.hasDraft,
    readerActionContextAtom: (context: any) => { mocks.context = context; },
}));
vi.mock('../../../react/atoms/agentRunAtoms', () => ({ sendWSMessageAtom: mocks.send }));
vi.mock('../../../react/store', () => ({
    store: {
        get: (atom: any) => {
            if (atom === atoms.user) return { id: 'user' };
            if (atom === atoms.navigation) return mocks.navigation;
            if (atom === atoms.hasDraft) return mocks.hasDraft;
            return undefined;
        },
        set: vi.fn(),
    },
}));
vi.mock('../../../react/utils/beginReaderActionThread', () => ({ beginReaderActionThread: mocks.begin }));
vi.mock('../../../react/events/eventManager', () => ({ eventManager: { dispatch: mocks.dispatch } }));
vi.mock('../../../react/hooks/useEventSubscription', () => ({
    useEventSubscription: (_name: string, handler: any) => { mocks.handler = handler; },
}));
vi.mock('../../../src/utils/prefs', () => ({ getPref: mocks.getPref }));
vi.mock('@beaver/agent-core/platform/logger', () => ({ logger: vi.fn() }));
import { useReaderAnnotationActionHandler } from '../../../react/hooks/useReaderAnnotationActionHandler';

const attachment = { id: 42, libraryID: 1, key: 'SOURCE' };
const location = { contentKind: 'pdf', currentPage: 6 };
const annotation = { id: 43, libraryID: 1, key: 'ANNOTATION' };
beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    mocks.current = true;
    mocks.context = null;
    mocks.items = [];
    mocks.hasDraft = false;
    mocks.navigation = 0;
    mocks.getPref.mockImplementation((key: string) => key === 'readerExplainInCurrentChat' ? true : undefined);
    mocks.begin.mockResolvedValue(() => mocks.current);
    mocks.add.mockImplementation(async (items) => { mocks.items = items; });
    vi.stubGlobal('Zotero', { Items: {
        getAsync: vi.fn(async () => attachment),
        getByLibraryAndKeyAsync: vi.fn(async () => annotation),
    } });
    useReaderAnnotationActionHandler();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it.each(['ask', 'explain'])('retains the originating paper and annotations for %s in another renderer', async (action) => {
    mocks.send.mockImplementation(async () => {
        expect(mocks.items).toEqual([attachment, annotation]);
        expect(mocks.context).toEqual({ item: attachment, location });
    });
    await mocks.handler({ action, annotationIds: ['ANNOTATION'], readerItemID: 42, readerLocation: location });
    await vi.runAllTimersAsync();
    expect(mocks.items).toEqual([attachment, annotation]);
    expect(mocks.context).toEqual({ item: attachment, location });
    expect(mocks.send).toHaveBeenCalledTimes(action === 'explain' ? 1 : 0);
});

it('sends annotation Explain into the current chat without starting a new one when the preference is on', async () => {
    await mocks.handler({ action: 'explain', annotationIds: ['ANNOTATION'], readerItemID: 42, readerLocation: location });
    await vi.runAllTimersAsync();
    expect(mocks.begin).not.toHaveBeenCalled();
    expect(mocks.newThread).not.toHaveBeenCalled();
    expect(mocks.items).toEqual([attachment, annotation]);
    expect(mocks.send).toHaveBeenCalledOnce();
});

it('keeps the original new-chat flow when the preference is off', async () => {
    mocks.getPref.mockImplementation((key: string) => key === 'readerExplainInCurrentChat' ? false : undefined);
    await mocks.handler({ action: 'explain', annotationIds: ['ANNOTATION'], readerItemID: 42 });
    await vi.runAllTimersAsync();
    expect(mocks.begin).toHaveBeenCalledOnce();
    expect(mocks.send).toHaveBeenCalledOnce();
});

it('stages annotations without sending when the message box has a draft', async () => {
    mocks.hasDraft = true;
    await mocks.handler({ action: 'explain', annotationIds: ['ANNOTATION'], readerItemID: 42, readerLocation: location });
    await vi.runAllTimersAsync();
    expect(mocks.items).toEqual([attachment, annotation]);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.dispatch).toHaveBeenCalledWith('focusInput', {});
});

it('does not set source context or send after navigation during item staging', async () => {
    mocks.add.mockImplementation(async () => { mocks.navigation += 1; });
    await mocks.handler({ action: 'explain', annotationIds: ['ANNOTATION'], readerItemID: 42 });
    await vi.runAllTimersAsync();
    expect(mocks.context).toBeNull();
    expect(mocks.send).not.toHaveBeenCalled();
});