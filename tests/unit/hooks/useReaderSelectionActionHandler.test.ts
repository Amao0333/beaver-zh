import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const atoms = vi.hoisted(() => ({
    user: { name: 'user' }, navigation: { name: 'navigation' }, resetToken: { name: 'resetToken' },
    listView: { name: 'listView' }, hasDraft: { name: 'hasDraft' }, searchable: { name: 'searchable' },
    attachQuote: { name: 'attachQuote' }, addItem: { name: 'addItem' }, actionContext: { name: 'actionContext' },
    send: { name: 'send' }, newThread: { name: 'newThread' }, popup: { name: 'popup' },
}));

const mocks = vi.hoisted(() => ({
    handler: undefined as any,
    send: vi.fn(),
    begin: vi.fn(),
    dispatch: vi.fn(),
    getPref: vi.fn(),
    navigation: 0,
    resetToken: 0,
    hasDraft: false,
    readerItemID: 55,
    storeGet: vi.fn(),
    storeSet: vi.fn(),
}));

vi.mock('../../../react/atoms/auth', () => ({ userAtom: atoms.user }));
vi.mock('../../../react/atoms/threads', () => ({ newThreadAtom: atoms.newThread }));
vi.mock('../../../react/atoms/threadNavigation', () => ({ threadNavigationSeqAtom: atoms.navigation }));
vi.mock('../../../react/atoms/ui', () => ({ isThreadListViewAtom: atoms.listView }));
vi.mock('../../../react/atoms/profile', () => ({ searchableLibraryIdsAtom: atoms.searchable }));
vi.mock('../../../react/atoms/messageComposition', () => ({
    addItemsToCurrentMessageItemsAtom: atoms.addItem,
    attachQuoteAtom: atoms.attachQuote,
    composerResetTokenAtom: atoms.resetToken,
    hasComposerDraftAtom: atoms.hasDraft,
    isReaderLibrarySearchable: () => true,
    notifyReaderLibraryExcludedAtom: atoms.popup,
    readerActionContextAtom: atoms.actionContext,
}));
vi.mock('../../../react/atoms/agentRunAtoms', () => ({ sendWSMessageAtom: atoms.send }));
vi.mock('../../../react/events/eventManager', () => ({ eventManager: { dispatch: mocks.dispatch } }));
vi.mock('../../../react/hooks/useEventSubscription', () => ({
    useEventSubscription: (_name: string, handler: any) => { mocks.handler = handler; },
}));
vi.mock('../../../react/store', () => ({ store: { get: mocks.storeGet, set: mocks.storeSet } }));
vi.mock('../../../react/utils/readerExplainPrompt', () => ({
    readerExplainMessage: () => ({ prompt: 'Explain this passage.', origin: { kind: 'reader_explain' } }),
}));
vi.mock('../../../react/utils/beginReaderActionThread', () => ({ beginReaderActionThread: mocks.begin }));
vi.mock('../../../react/utils/readerUtils', () => ({ getCurrentReader: () => ({ itemID: mocks.readerItemID }) }));
vi.mock('../../../react/types/attachments/converters', () => ({
    toQuoteAttachment: (item: any, selection: any, origin: string, kind: string) => ({
        type: 'quote', quote_id: 'quote-1', text: selection.text, origin, content_kind: kind,
        source: item.parentID ? item.parentItem.getField('title') : { zotero_key: 'SOURCE', library_id: 1 },
    }),
}));
vi.mock('../../../react/utils/popupMessageUtils', () => ({ addPopupMessageAtom: atoms.popup }));
vi.mock('../../../src/utils/prefs', () => ({ getPref: mocks.getPref }));
vi.mock('@beaver/agent-core/platform/logger', () => ({ logger: vi.fn() }));

import { useReaderSelectionActionHandler } from '../../../react/hooks/useReaderSelectionActionHandler';

const item = { id: 55, key: 'SOURCE', libraryID: 1, parentItem: undefined };
const selection = { text: 'Selected passage', page: 3 };

beforeEach(() => {
    vi.clearAllMocks();
    mocks.navigation = 0;
    mocks.resetToken = 0;
    mocks.hasDraft = false;
    mocks.readerItemID = 55;
    mocks.getPref.mockImplementation((key: string) => ({
        readerExplainInCurrentChat: true,
        readerExplainPrompt: '',
    } as Record<string, unknown>)[key]);
    mocks.begin.mockImplementation(async (newThread: any) => {
        await newThread({ skipAutoPopulate: true });
        return () => true;
    });
    mocks.storeGet.mockImplementation((atom: any) => {
        if (atom === atoms.user) return { id: 'user' };
        if (atom === atoms.navigation) return mocks.navigation;
        if (atom === atoms.resetToken) return mocks.resetToken;
        if (atom === atoms.hasDraft) return mocks.hasDraft;
        if (atom === atoms.searchable) return [1];
        return undefined;
    });
    mocks.storeSet.mockImplementation((atom: any, ...args: any[]) => {
        if (atom === atoms.attachQuote) return { ...args[0], quote_id: 'quote-1' };
        if (atom === atoms.addItem) return undefined;
        return undefined;
    });
    vi.stubGlobal('Zotero', { Items: {
        getAsync: vi.fn(async () => item),
        loadDataTypes: vi.fn(async () => {}),
    } });
    useReaderSelectionActionHandler();
});

afterEach(() => { vi.unstubAllGlobals(); });

it('sends Explain into the current chat without starting a new one when the preference is on', async () => {
    await mocks.handler({ action: 'explain', ...selection, readerItemID: 55 });
    expect(mocks.begin).not.toHaveBeenCalled();
    expect(mocks.storeSet).not.toHaveBeenCalledWith(atoms.newThread, expect.anything());
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.listView, false);
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.send, 'Explain this passage.', {
        fromComposer: true, origin: { kind: 'reader_explain' },
    });
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.actionContext, expect.objectContaining({ item, quoteId: 'quote-1' }));
});

it('keeps the original new-chat flow when the preference is off', async () => {
    mocks.getPref.mockImplementation((key: string) => key === 'readerExplainInCurrentChat' ? false : '');
    await mocks.handler({ action: 'explain', ...selection, readerItemID: 55 });
    expect(mocks.begin).toHaveBeenCalledOnce();
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.newThread, { skipAutoPopulate: true, leaveUnsent: true });
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.send, 'Explain this passage.', {
        fromComposer: true, origin: { kind: 'reader_explain' },
    });
});

it('stages the passage in the composer instead of sending when the draft is not empty', async () => {
    mocks.hasDraft = true;
    await mocks.handler({ action: 'explain', ...selection, readerItemID: 55 });
    expect(mocks.begin).not.toHaveBeenCalled();
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.attachQuote, expect.objectContaining({ quote_id: 'quote-1' }));
    expect(mocks.storeSet).not.toHaveBeenCalledWith(atoms.send, expect.anything(), expect.anything());
    expect(mocks.dispatch).toHaveBeenCalledWith('focusInput', {});
});

it('leaves Ask behavior unchanged with the preference on', async () => {
    await mocks.handler({ action: 'ask', ...selection, readerItemID: 55 });
    expect(mocks.begin).not.toHaveBeenCalled();
    expect(mocks.storeSet).not.toHaveBeenCalledWith(atoms.send, expect.anything(), expect.anything());
    expect(mocks.dispatch).toHaveBeenCalledWith('focusInput', {});
});

it('quotes a passage from a file whose parent item was not loaded yet', async () => {
    // A reader restored at startup can show a file whose library was never
    // opened: Zotero then throws for the parent until it is loaded by id.
    let parentLoaded = false;
    const parent = { id: 1, getField: () => 'The paper' };
    const attachment = { id: 2, parentID: 1, get parentItem() { if (!parentLoaded) throw new Error('UnloadedDataException'); return parent; } };
    vi.stubGlobal('Zotero', { Items: {
        getAsync: vi.fn(async (ids: number | number[]) => {
            if (!Array.isArray(ids)) return attachment;
            parentLoaded = true;
            return [parent];
        }),
        loadDataTypes: vi.fn(async () => undefined),
    } });
    await mocks.handler({ action: 'ask', readerItemID: 2, text: 'A passage' });
    expect(mocks.storeSet).not.toHaveBeenCalledWith(atoms.popup, expect.anything());
    expect(mocks.storeSet).toHaveBeenCalledWith(atoms.attachQuote, expect.objectContaining({
        text: 'A passage', source: 'The paper',
    }));
});
