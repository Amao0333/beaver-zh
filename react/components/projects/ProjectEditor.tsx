import { uiText } from '../../../src/utils/uiText';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAtom, useAtomValue, useStore } from 'jotai';
import { MAX_QUOTE_TEXT_BYTES, mergeMessageAttachments, messageAttachmentIdentity, type MessageAttachment } from '@beaver/agent-core/types/attachments/apiTypes';
import type { Project } from '@beaver/agent-core/transport/threadService';
import { isApiError } from '@beaver/agent-core/types/apiErrors';
import { useAddSourcesMenu, type AddSourcesMenuHandle } from '@beaver/agent-ui/composer/useAddSourcesMenu';
import Button from '@beaver/agent-ui/primitives/Button';
import { isImeKeyEvent } from '@beaver/agent-ui/primitives/ime';
import { resolveLibraryRef } from '../../../src/utils/libraryIdentity';
import { canAccessProjectSources } from '../../../src/services/threads/projectAccess';
import { userIdAtom } from '../../atoms/auth';
import { draftProjectIdAtom } from '../../atoms/messageComposition';
import { searchableLibraryIdsAtom } from '../../atoms/profile';
import { projectEditorAtom, type ProjectEditorState } from '../../atoms/threadList';
import { threadNavigationSeqAtom } from '../../atoms/threadNavigation';
import { collectionToReference } from '../../utils/zoteroReferences';
import { RequestChips } from '../agentRuns/requestChips/RequestChips';
import DragDropWrapper from '../input/DragDropWrapper';
import { CancelIcon, Folder02Icon, Icon, PlusSignIcon } from '../icons/icons';
import AddSourcesMenu from '../ui/menus/AddSourcesMenu';
import { useAttachmentPicks } from '../ui/menus/RequestSourcesMenu';

const areaAnnotationError = uiText('Area annotations aren’t supported in projects.', '项目暂不支持区域批注。');
const entries = { libraries: false, tags: false, notes: true, files: true, scopeVerb: 'add' } as const;
const noop = () => {};

export function ProjectEditor() {
    const user = useAtomValue(userIdAtom);
    const [editor, setEditor] = useAtom(projectEditorAtom);
    useEffect(() => {
        if (user) void Zotero.Beaver.threads.loadProjects();
    }, [user]);
    if (!editor || !user) return null;
    const close = () => setEditor(null);
    return editor.project
        ? <ProjectSettings key={editor.project.id} id={editor.project.id} editor={editor} close={close} />
        : <ProjectForm editor={editor} close={close} />;
}

type FormProps = { editor: ProjectEditorState; close: () => void };

function trapTab(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === 'Tab') {
        const fields = event.currentTarget.querySelectorAll<HTMLElement>('button:enabled, input:enabled, textarea:enabled');
        const first = fields[0], last = fields[fields.length - 1];
        if (event.target === (event.shiftKey ? first : last)) {
            event.preventDefault();
            (event.shiftKey ? last : first)?.focus();
        }
    }
}

function ProjectSettings({ id, ...props }: FormProps & { id: string }) {
    const [project, setProject] = useState<Project | null>(null);
    const [failure, setFailure] = useState<'missing' | 'retry' | null>(null);
    useEffect(() => {
        if (failure) return;
        let current = true;
        void Zotero.Beaver.threads.getProject(id).then(
            data => { if (current) setProject(data); },
            error => {
                if (!current) return;
                const missing = isApiError(error) && error.status === 404;
                if (missing) void Zotero.Beaver.threads.loadProjects(true);
                setFailure(missing ? 'missing' : 'retry');
            },
        );
        return () => { current = false; };
    }, [id, failure]);
    if (project) return <ProjectForm {...props} project={project} />;
    return (
        <div className="project-overlay">
            <div className="project-editor" role="dialog" aria-modal="true" aria-label={uiText('Project Settings', '项目设置')}
                onKeyDown={event => {
                    event.stopPropagation();
                    if (event.key === 'Escape') props.close();
                    trapTab(event);
                }}>
                <span role="status">{failure === 'missing' ? uiText('This project is no longer available.', '此项目已不可用。')
                    : failure ? uiText('Could not load Project Settings.', '无法加载项目设置。') : uiText('Loading Project Settings…', '正在加载项目设置…')}</span>
                <div className="display-flex justify-end gap-2">
                    <Button autoFocus variant="subtle" onClick={props.close}>{uiText('Cancel', '取消')}</Button>
                    {failure === 'retry' && <Button variant="solid" onClick={event => {
                        event.currentTarget.parentElement?.querySelector('button')?.focus();
                        setFailure(null);
                    }}>{uiText('Retry', '重试')}</Button>}
                </div>
            </div>
        </div>
    );
}

function ProjectForm({ editor, close, project }: FormProps & { project?: Project }) {
    const store = useStore();
    const [navigation] = useState(() => store.get(threadNavigationSeqAtom));
    const { moveThreadId, select } = editor;
    const [name, setName] = useState(project?.data.name ?? '');
    const [description, setDescription] = useState(project?.data.description ?? '');
    const [attachments, setAttachments] = useState<MessageAttachment[]>(project?.data.attachments ?? []);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [portal, setPortal] = useState<HTMLDivElement | null>(null);
    const menuRef = useRef<AddSourcesMenuHandle | null>(null);
    const focusContext = useCallback(() => {
        portal?.querySelector<HTMLButtonElement>('.project-context button[aria-haspopup="menu"]')?.focus();
    }, [portal]);
    const menu = useAddSourcesMenu({
        verticalPosition: 'below', deleteTrailingQuery: noop, focusEditor: focusContext, setMessageContent: noop, menuRef,
    });
    const add = useCallback((incoming: MessageAttachment[]) => {
        const supported = incoming.filter(a => a.type !== 'annotation' || a.annotation_type !== 'image');
        if (supported.length !== incoming.length) setError(areaAnnotationError);
        if (supported.length) setAttachments(previous => mergeMessageAttachments(previous, supported));
    }, []);
    const remove = useCallback((key: string) => {
        setError('');
        setAttachments(previous => previous.filter(a => messageAttachmentIdentity(a) !== key));
    }, []);
    const picks = useAttachmentPicks({
        attachments, editSessionId: 0, onAddAttachments: add, onRemoveAttachment: remove, onError: setError,
    });
    const addCollection = useCallback((collection: Zotero.Collection) => {
        if (collection.deleted || !store.get(searchableLibraryIdsAtom).includes(collection.libraryID)) {
            setError(uiText('This collection is unavailable or belongs to an excluded library.', '此分类不可用，或属于已排除的文献库。'));
            return;
        }
        add([{ type: 'collection', ...collectionToReference(collection) }]);
    }, [add, store]);
    const collections = useMemo(() => attachments.flatMap(a => {
        if (a.type !== 'collection') return [];
        const libraryID = resolveLibraryRef(a);
        if (!libraryID) return [];
        const id = Zotero.Collections.getIDFromLibraryAndKey(libraryID, a.zotero_key);
        return typeof id === 'number' ? [{ id, key: messageAttachmentIdentity(a) }] : [];
    }), [attachments]);
    const pickCollection = useCallback((id: number) => {
        const picked = collections.find(c => c.id === id);
        if (picked) return remove(picked.key);
        const collection = Zotero.Collections.get(id);
        if (collection) addCollection(collection);
    }, [collections, remove, addCollection]);
    const libraries = useAtomValue(searchableLibraryIdsAtom);
    const unavailable = useMemo(() => !canAccessProjectSources(attachments, libraries), [attachments, libraries]);
    const title = project ? uiText('Project Settings', '项目设置') : uiText('New Project', '新建项目');
    const canSave = !!name.trim() && !saving && !picks.pendingCount;
    const submit = async () => {
        if (!canSave) return;
        setError('');
        const encoder = new TextEncoder();
        const quotedBytes = attachments.reduce((sum, a) => a.type === 'quote' ? sum + encoder.encode(a.text).length : sum, 0);
        if (quotedBytes > MAX_QUOTE_TEXT_BYTES) {
            setError(uiText('Quoted text exceeds 64,000 bytes. Remove a quote or add a shorter passage.', '引用文字超过 64,000 字节。请移除一段引文或缩短所选文字。'));
            return;
        }
        if (project?.data.attachments !== attachments && unavailable) {
            setError(uiText('Remove unavailable or excluded sources before saving.', '请先移除不可用或已排除的来源，再保存。'));
            return;
        }
        setSaving(true);
        const current = () => store.get(projectEditorAtom) === editor;
        try {
            const fields = { name: name.trim(), description: description.trim() || null };
            const saved = project
                ? await Zotero.Beaver.threads.saveProject(project.id, {
                    ...fields, updated_at: project.updated_at,
                    ...(project.data.attachments !== attachments ? { attachments } : {}),
                })
                : await Zotero.Beaver.threads.saveProject(null, { ...fields, version: 1, attachments });
            if (!current()) return;
            if (select && store.get(threadNavigationSeqAtom) === navigation) store.set(draftProjectIdAtom, saved.id);
            if (moveThreadId) {
                try {
                    await Zotero.Beaver.threads.moveThread(moveThreadId, saved.id);
                } catch {
                    portal?.ownerDocument.defaultView?.alert(uiText('Project created, but the chat could not be moved. Use the chat menu to try again.', '已创建项目，但未能移动对话。请在对话菜单中重试。'));
                }
            }
            if (current()) close();
        } catch (error) {
            setSaving(false);
            setError(isApiError(error) && error.status === 409
                ? uiText('This project changed elsewhere. Copy your edits, then reopen Project Settings to see the latest version.', '项目已在别处修改。请先复制当前修改，再重新打开项目设置查看最新版本。')
                : project ? uiText('Could not save this project. Your edits are still here. Try again.', '无法保存项目。你的修改仍保留在此处，请重试。')
                    : uiText('Could not confirm creation. Check your project list before trying again to avoid a duplicate.', '无法确认项目是否创建成功。请先检查项目列表，以免重复创建。'));
        }
    };

    return (
        <div className="project-overlay" ref={setPortal}>
            <form className="project-editor" role="dialog" aria-modal="true" aria-label={title}
                onDropCapture={() => setError('')}
                onSubmit={event => { event.preventDefault(); void submit(); }}
                onKeyDown={event => {
                    if (menu.isOpen || isImeKeyEvent(event.nativeEvent)) return;
                    event.stopPropagation();
                    if (event.key === 'Escape' && !saving) { event.preventDefault(); close(); }
                    trapTab(event);
                }}>
                <div className="display-flex items-center justify-between">
                    <strong className="text-xl">{title}</strong>
                    <Button type="button" variant="ghost-secondary" ariaLabel={uiText('Close', '关闭')} icon={CancelIcon} onClick={close} disabled={saving} />
                </div>
                <label>
                    {uiText('Name', '名称')}
                    <span className="project-field display-flex items-center gap-2">
                        <Icon icon={Folder02Icon} size={16} className="font-color-secondary flex-shrink-0" />
                        <input autoFocus placeholder={uiText('Research project', '研究项目')} value={name} maxLength={200} disabled={saving}
                            onChange={event => setName(event.target.value)} />
                    </span>
                </label>
                <label>
                    {uiText('Instructions for chats in this project', '项目对话指令')} <span className="font-color-tertiary">{uiText('(optional)', '（选填）')}</span>
                    <textarea className="project-field" rows={4} placeholder={uiText('What is this project about?', '请简要介绍项目内容和要求')}
                        value={description} maxLength={16000} disabled={saving} onChange={event => setDescription(event.target.value)} />
                </label>
                <DragDropWrapper target={{ ...picks, areaAnnotationError, disabled: saving, addCollection, addAttachments: add, onError: setError }}>
                    <div className="project-context">
                        <div className="display-flex items-center justify-between">
                            <span>{uiText('Context', '上下文')} <span className="font-color-tertiary">{uiText('(optional)', '（选填）')}</span></span>
                            <AddSourcesMenu ref={menuRef} isMenuOpen={menu.isOpen} menuPosition={menu.position}
                                searchQuery={menu.query} querySource={menu.querySource} onQueryChange={menu.setQuery}
                                onOpen={position => { setError(''); menu.openFromButton(position); }} onDismiss={menu.dismiss} onCommit={menu.commit}
                                onResetQuery={menu.resetQuery} verticalPosition="below" menuPortalContainer={portal}
                                disabled={saving} menuAlign="end" triggerLabel={uiText('Add project context', '添加项目上下文')} triggerClassName="variant-ghost-secondary icon-only"
                                triggerContent={<Icon icon={PlusSignIcon} />}
                                target={{ ...picks, entries, pickCollection, setFilters: noop,
                                    filters: { libraryIds: [], collectionIds: collections.map(c => c.id), tagSelections: [] } }} />
                        </div>
                        {/* <div className="font-color-secondary text-sm">Beaver uses these sources as background and can search elsewhere.</div> */}
                        {attachments.length ? (
                            <RequestChips userPrompt={{ attachments }} editing={saving ? undefined : {
                                onRemove: ref => { if (ref.kind === 'attachment') remove(ref.key); },
                                onRemoveAll: attachments.length > 1 ? () => setAttachments([]) : undefined,
                            }} />
                        ) : <div className="project-drop-hint">{uiText('Drop Zotero items, collections or files here, or use +', '将 Zotero 条目、分类或文件拖到此处，或点击「+」添加')}</div>}
                        {unavailable && <div className="font-color-secondary text-sm" role="status">
                            {uiText('Some sources belong to unavailable or excluded libraries. Beaver skips them on this device.', '部分来源所属的文献库不可用或已被排除。Beaver 会在此设备上跳过这些来源。')}
                        </div>}
                        {!!picks.pendingCount && <span role="status">{uiText('Adding sources…', '正在添加来源…')}</span>}
                    </div>
                </DragDropWrapper>
                {error && <div role="alert" className="font-color-red text-sm">{error}</div>}
                <div className="display-flex justify-end gap-2">
                    <Button type="button" variant="subtle" onClick={close} disabled={saving}>{uiText('Cancel', '取消')}</Button>
                    <Button type="submit" variant="solid" disabled={!canSave} loading={saving}>{project ? uiText('Save changes', '保存修改') : moveThreadId ? uiText('Create and move chat', '创建项目并移入对话') : uiText('Create project', '创建项目')}</Button>
                </div>
            </form>
        </div>
    );
}
