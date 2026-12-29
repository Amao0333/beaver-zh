import { uiText } from '../../../../../src/utils/uiText';
import React, { useLayoutEffect, useRef, useState } from 'react';
import {
    CheckmarkCircleIcon,
    DocumentValidationIcon,
    FlowConnectionIcon,
    GlobalSearchIcon,
    Icon,
    PdfIcon,
    Spinner,
} from '../../../icons/icons';
import { useShowcaseTimeline, type ShowcaseBeat } from './useShowcaseTimeline';

type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;

/** What the user asks, and the steps Beaver takes to answer it. */
const PROMPT = uiText("Find recent papers on CAR-T therapy for solid tumors that aren't in my library", '查找最近发表且尚未收入我文献库的实体瘤 CAR-T 疗法研究');
const SEARCH_NOTE = uiText('Searching research papers, PubMed and the web.', '正在检索学术论文、PubMed 和网页。');
const CITATION_NOTE = uiText('Following the citations of the key trial.', '正在追踪关键试验的引用关系。');

interface ToolLine {
    icon: IconComponent;
    /** The label while the call runs. */
    running: string;
    /** The label once it returns, and its count. */
    done: string;
    count: string;
}

const SEARCHES: readonly ToolLine[] = [
    { icon: GlobalSearchIcon, running: uiText('Literature search: CAR-T solid tumors', '文献检索：实体瘤 CAR-T'), done: uiText('Literature search: CAR-T solid tumors', '文献检索：实体瘤 CAR-T'), count: uiText('(15 results)', '（15 条结果）') },
    { icon: GlobalSearchIcon, running: uiText('PubMed search: CAR-T solid tumors', 'PubMed 检索：实体瘤 CAR-T'), done: uiText('PubMed search: CAR-T solid tumors', 'PubMed 检索：实体瘤 CAR-T'), count: uiText('(20 of 3362)', '（显示 20 条，共 3362 条）') },
    { icon: GlobalSearchIcon, running: uiText('Web search: CAR-T solid tumors', '网页检索：实体瘤 CAR-T'), done: uiText('Web search: CAR-T solid tumors', '网页检索：实体瘤 CAR-T'), count: uiText('(10 results)', '（10 条结果）') },
];

const CITATIONS: readonly ToolLine[] = [
    { icon: FlowConnectionIcon, running: uiText('Finding references', '正在查找参考文献'), done: uiText('References in Mackensen et al. 2023', 'Mackensen 等（2023）的参考文献'), count: uiText('(20 of 39)', '（显示 20 条，共 39 条）') },
    { icon: FlowConnectionIcon, running: uiText('Finding citing works', '正在查找引用本文的研究'), done: uiText('Citations to Mackensen et al. 2023', '引用 Mackensen 等（2023）的研究'), count: uiText('(20 of 344)', '（显示 20 条，共 344 条）') },
];

/** The papers the import adds: a few of them, and how many it adds in all. */
const IMPORTED = [
    { title: 'CLDN6-specific CAR-T cells plus amplifying RNA vaccine in solid tumors', byline: 'Mackensen 2023' },
    { title: 'Claudin18.2-specific CAR T cells in gastrointestinal cancers', byline: 'Qi 2022' },
    { title: 'GD2-CAR T cell therapy for H3K27M-mutated diffuse midline gliomas', byline: 'Majzner 2022' },
] as const;
const IMPORT_TOTAL = 5;
const IMPORT_WITH_PDF = 4;

/** Spinner takes its own `size`; drawn through `Icon` it keeps its default 16px. */
const SPINNER_SIZE = 10;

type Phase = 'pending' | 'running' | 'done';

interface Frame {
    /** The prompt is in the chat. */
    prompt: boolean;
    searches: Phase;
    citations: Phase;
    import: Phase;
}

type Beat = ShowcaseBeat<Frame>;

const START: Frame = { prompt: false, searches: 'pending', citations: 'pending', import: 'pending' };

/**
 * The story, beat by beat: the request lands, three sources are searched at
 * once, the citations of the key trial are followed, and the strongest papers
 * are imported with their PDFs. Then it starts over.
 */
const TIMELINE: readonly Beat[] = [
    { frame: START, holdMs: 400 },
    { frame: { ...START, prompt: true }, holdMs: 900 },
    { frame: { ...START, prompt: true, searches: 'running' }, holdMs: 1600 },
    { frame: { ...START, prompt: true, searches: 'done' }, holdMs: 700 },
    { frame: { ...START, prompt: true, searches: 'done', citations: 'running' }, holdMs: 1400 },
    { frame: { prompt: true, searches: 'done', citations: 'done', import: 'pending' }, holdMs: 600 },
    { frame: { prompt: true, searches: 'done', citations: 'done', import: 'running' }, holdMs: 1400 },
    { frame: { prompt: true, searches: 'done', citations: 'done', import: 'done' }, holdMs: 4200 },
];

/** The same story as stills, for a user who asked for less motion. */
const STILL_TIMELINE: readonly Beat[] = [
    { frame: { ...START, prompt: true, searches: 'done' }, holdMs: 3000 },
    { frame: { prompt: true, searches: 'done', citations: 'done', import: 'pending' }, holdMs: 3000 },
    { frame: { prompt: true, searches: 'done', citations: 'done', import: 'done' }, holdMs: 4500 },
];

/** A tool call as the chat draws it: a spinner and shimmering label, then the icon and the count. */
const ToolRow: React.FC<{ line: ToolLine; phase: Exclude<Phase, 'pending'> }> = ({ line, phase }) => (
    <div className="beaver-sources-showcase__tool beaver-sources-showcase__enter">
        {phase === 'running'
            ? <Spinner size={SPINNER_SIZE} className="flex-shrink-0" />
            : <Icon icon={line.icon} size={12} className="flex-shrink-0" />}
        <span className={`beaver-sources-showcase__tool-label ${phase === 'running' ? 'shimmer-text' : ''}`}>
            {phase === 'running' ? line.running : line.done}
        </span>
        {phase === 'done' && <span className="beaver-sources-showcase__tool-count">{line.count}</span>}
    </div>
);

const Note: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <p className="beaver-sources-showcase__note beaver-sources-showcase__enter">{children}</p>
);

/** The import card under the answer: its count, then the papers it added. */
const ImportCard: React.FC<{ phase: Phase }> = ({ phase }) => (
    <div className="beaver-sources-showcase__import beaver-sources-showcase__enter">
        <div className="beaver-sources-showcase__import-header">
            {phase === 'running' ? (
                <Spinner size={SPINNER_SIZE} className="flex-shrink-0" />
            ) : (
                <Icon
                    icon={phase === 'done' ? CheckmarkCircleIcon : DocumentValidationIcon}
                    size={12}
                    className={phase === 'done' ? 'font-color-green' : ''}
                />
            )}
            <span className="font-color-primary font-medium">{phase === 'done' ? uiText('Imported', '已导入') : uiText('Import', '导入')}</span>
            <span>
                {IMPORT_TOTAL} {uiText("Items", '个条目')}{phase === 'done' ? uiText(` (${IMPORT_WITH_PDF} with full text)`, `（其中 ${IMPORT_WITH_PDF} 个含全文）`) : ''}
            </span>
        </div>
        {phase === 'done' && IMPORTED.map((paper) => (
            <div key={paper.byline} className="beaver-sources-showcase__paper beaver-sources-showcase__enter">
                <Icon icon={PdfIcon} size={12} className="flex-shrink-0" />
                <span className="beaver-sources-showcase__paper-title">{paper.title}</span>
                <span className="beaver-sources-showcase__paper-byline">{paper.byline}</span>
            </div>
        ))}
    </div>
);

/**
 * How far the chat has scrolled: the height of whatever runs past the bottom
 * of its slot, measured after each frame. Zero while everything fits.
 */
function useScrollOffset(viewportRef: React.RefObject<HTMLElement>, contentRef: React.RefObject<HTMLElement>, frame: Frame): number {
    const [offset, setOffset] = useState(0);
    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const content = contentRef.current;
        if (!viewport || !content) return;
        setOffset(Math.max(0, content.offsetHeight - viewport.clientHeight));
    }, [viewportRef, contentRef, frame]);
    return offset;
}

/**
 * The release note's visual for finding sources: a request for papers the
 * library is missing, answered by searching research papers, PubMed and the
 * web at once, following a key trial's citations, and importing the best
 * papers with their PDFs. The chat grows down from the top and, once it fills
 * the slot, scrolls as the sidebar does. Rows use the chat's spinner, shimmer
 * and icons, so they read like the sidebar. Purely decorative: nothing in it
 * takes the pointer or focus.
 */
const FindSourcesShowcase: React.FC = () => {
    const rootRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);
    const frame = useShowcaseTimeline(rootRef, TIMELINE, STILL_TIMELINE);
    const offset = useScrollOffset(viewportRef, contentRef, frame);

    return (
        <div ref={rootRef} className="beaver-showcase beaver-sources-showcase" aria-hidden="true">
            <div
                ref={viewportRef}
                className={`beaver-sources-showcase__stage ${offset > 0 ? 'beaver-sources-showcase__stage--scrolled' : ''}`}
            >
                <div
                    ref={contentRef}
                    className="beaver-sources-showcase__chat"
                    style={{ transform: offset > 0 ? `translateY(-${offset}px)` : undefined }}
                >
                    {frame.prompt && (
                        <div className="user-message-display user-message-display-text beaver-sources-showcase__prompt beaver-sources-showcase__enter">
                            {PROMPT}
                        </div>
                    )}
                    {frame.searches !== 'pending' && (
                        <>
                            <Note>{SEARCH_NOTE}</Note>
                            {SEARCHES.map((line) => (
                                <ToolRow key={line.done} line={line} phase={frame.searches as Exclude<Phase, 'pending'>} />
                            ))}
                        </>
                    )}
                    {frame.citations !== 'pending' && (
                        <>
                            <Note>{CITATION_NOTE}</Note>
                            {CITATIONS.map((line) => (
                                <ToolRow key={line.done} line={line} phase={frame.citations as Exclude<Phase, 'pending'>} />
                            ))}
                        </>
                    )}
                    {frame.citations === 'done' && <ImportCard phase={frame.import} />}
                </div>
            </div>
        </div>
    );
};

export default FindSourcesShowcase;
