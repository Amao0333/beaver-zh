import { actionDisplay } from '../utils/actionLabels';
import { uiText } from '../../src/utils/uiText';
/**
 * Feature-credit tasks this client knows how to present.
 *
 * The server owns the task list, the amounts and whether a task is done
 * (`profile.feature_credits`); this registry only supplies the words and the
 * action each task teaches. Keys the server sends that are not listed here
 * are not shown, so the server can add a task before the client supports it.
 */

import type { Action } from '@beaver/agent-core/types/actions';
import { ALL_BUILTIN_ACTIONS } from '../types/builtinActions';

/** How the user organizes the library, used to pick fitting examples. */
export interface LibraryShape {
    /** Collections across the searchable libraries. */
    collectionCount: number;
    /** Whether any item in a searchable library has a manual tag. */
    usesTags: boolean;
}

/** A complete request the setup card offers to put after the /command. */
export interface FeatureTaskExample {
    /** Put after the /command when picked; the user reviews it before sending. */
    text: string;
    /** Shown only when this returns true for the user's library. */
    when?: (shape: LibraryShape) => boolean;
}

/** The setup card's "what should Beaver do" step, which is optional. */
export interface FeatureTaskPrompt {
    heading: string;
    /** Under the heading, above any examples. */
    hint: string;
    /**
     * Set on a task that works on an attached collection's papers: shown
     * instead of `hint` and the examples while one is attached. `{collection}`
     * stands for what is attached.
     */
    collectionHint?: string;
    /**
     * Set on a task that works on attached papers: shown instead of `hint` and
     * the examples while two or more are attached and no collection is.
     * `{papers}` stands for them.
     */
    itemsHint?: string;
    /**
     * Set on a task with an `itemsHint`: shown instead of `hint` while a
     * single paper is attached, which is not enough for the task to work on.
     */
    onePaperHint?: string;
    /**
     * Set on a task that works on a research table's papers: shown instead of
     * `hint` and the examples while a table is attached or open in its tab,
     * and no collection is attached. `{table}` stands for the table.
     */
    tableHint?: string;
}

export interface FeatureTaskDefinition {
    key: string;
    /** The action's title ("Compare papers in a table"), for the setup card. */
    title: string;
    /** The action's home screen button label ("Compare papers"). */
    label: string;
    /** The built-in action the setup card stages. */
    actionId: string;
    /**
     * `pdf`: the task works on an attached PDF, which the card asks for.
     * `none`: Beaver finds what to work on in the library. Whatever the chat
     * input carries is still sent, but the card does not ask for it.
     */
    attach: 'pdf' | 'none';
    /** The task does not run on the user's own API key. */
    requiresBeaverModel?: boolean;
    /**
     * The task works on papers already in the library, so it cannot start in a
     * small one (see `featureTaskUnavailableAtom`).
     */
    needsPapers?: boolean;
    /**
     * The setup card's "what should Beaver do" step. Without it the action
     * runs as is, and the card asks only for what it works on.
     */
    prompt?: FeatureTaskPrompt;
    /**
     * Complete requests the prompt step offers, for a task whose request is
     * not just a topic: picking one puts it after the /command.
     */
    examples?: FeatureTaskExample[];
    /** Added after the reward line under the steps. */
    footnote?: string;
    /** The card shown once the task is earned. */
    completion: {
        /** One sentence on what to do with the answer, or what else the skill can do. */
        tip: string;
        /**
         * One sentence on how to run the action again. `{action}` stands for
         * how to start it: its home screen button, or the / menu when the
         * button is not on the user's home screen.
         */
        reuse: string;
        docsUrl: string;
        /**
         * Shown instead of the tip and the docs link once the note the run
         * wrote is in the library, followed by the export icon of the note's
         * card above.
         */
        noteTip?: string;
        /**
         * Shown instead of the tip and the docs link when the run made a
         * table: one sentence, then a link that opens the table.
         */
        tableTip?: { text: string; label: string };
        /**
         * Shown below the table tip while the table still has exactly the
         * `rows` papers the task caps a first table at: says the cap was for
         * speed, and a link puts `prompt` in the chat input, so the user asks
         * for the rest in a follow-up (charged as usual, with the fill card's
         * cost first). `{count}` stands for the number of papers. With no
         * credits to spend, `noCredits` replaces the sentence and the link
         * opens Plan & Usage instead.
         */
        addPapers?: { rows: number; text: string; noCredits: string; label: string; prompt: string };
        /**
         * A starter action of the user's own, offered instead of the docs
         * link: clicking saves it as a custom action and opens it for editing.
         * The tip runs on into its label, which ends the sentence.
         */
        customAction?: {
            label: string;
            template: Pick<Action, 'title' | 'description' | 'text' | 'argumentHint' | 'targets' | 'category'>;
        };
    };
}

const DOCS_BASE_URL = 'https://www.beaverapp.ai/docs';

type TaskWords = Omit<FeatureTaskDefinition, 'title' | 'label'>;

/**
 * The tasks, in the order of their home screen buttons. Each task is named by
 * its action (see `withActionNames`).
 */
const TASKS: TaskWords[] = [
    {
        // The key predates the action: the task once created a project
        // collection. Grant keys are persisted, so the key stays.
        key: 'start_project',
        actionId: 'builtin-find-papers',
        attach: 'none',
        prompt: {
            heading: uiText('What should Beaver search for?', '你想搜索什么？'),
            hint: uiText('Type a topic or research question, or send as is and Beaver suggests topics from your library.', '输入主题或研究问题，或直接发送，让 Beaver 根据你的文献库推荐主题。'),
            collectionHint: uiText('Beaver looks for papers missing from {collection}. To search for something else, type a topic.', 'Beaver 将查找「{collection}」中缺失的论文。要搜索其他内容，请输入主题。'),
            tableHint: uiText('Beaver looks for papers that belong in {table}. To search for something else, type a topic.', 'Beaver 将查找适合加入「{table}」的论文。要搜索其他内容，请输入主题。'),
        },
        completion: {
            tip: uiText('Import the papers you want from the answer above.', '可从上面的回答中导入所需论文。'),
            reuse: uiText('Next time, {action}. Select a collection first to find what it’s missing.', '下次可直接{action}。先选中一个分类，就能查找其中缺失的文献。'),
            docsUrl: `${DOCS_BASE_URL}/find-sources`,
        },
    },
    {
        key: 'literature_review',
        actionId: 'builtin-collection-literature-review',
        attach: 'none',
        prompt: {
            heading: uiText('What should the review cover?', '综述要涵盖哪些内容？'),
            hint: uiText('Type a topic, or send as is and Beaver suggests topics from your library. You can add a purpose or length.', '输入主题或直接发送，让 Beaver 根据你的文献库推荐主题。还可以指定目的或篇幅。'),
            collectionHint: uiText('Beaver reviews the papers in {collection}. Add a purpose or length, or send as is.', 'Beaver 将综述「{collection}」中的论文。可指定目的或篇幅，也可直接发送。'),
            itemsHint: uiText('Beaver reviews {papers}. Add a purpose or length, or send as is.', 'Beaver 将综述{papers}。可指定目的或篇幅，也可直接发送。'),
            onePaperHint: uiText('One paper isn’t enough for a review. Type @ to add more papers or a collection, or type a topic.', '一篇论文不足以撰写综述。输入 @ 添加更多论文或分类，也可输入主题。'),
            tableHint: uiText('Beaver reviews the papers in {table}. Add a purpose or length, or send as is.', 'Beaver 将综述「{table}」中的论文。可指定目的或篇幅，也可直接发送。'),
        },
        completion: {
            tip: uiText('Click a citation to open the passage it cites.', '点击引用可打开对应的原文。'),
            reuse: uiText('Next time, select papers or a collection and {action}.', '下次可选中论文或分类，然后{action}。'),
            noteTip: uiText('Your review is saved as a Zotero note. Export it to Word, PDF or LaTeX with', '综述已保存为 Zotero 笔记。要导出为 Word、PDF 或 LaTeX，请点击'),
            docsUrl: `${DOCS_BASE_URL}/notes`,
        },
    },
    {
        key: 'research_table',
        actionId: 'builtin-research-table',
        attach: 'none',
        needsPapers: true,
        requiresBeaverModel: true,
        prompt: {
            heading: uiText('What should the table compare?', '你想在表格中比较什么？'),
            hint: uiText('Type a topic, or send as is and Beaver suggests topics from your library. You can say what to ask of each paper.', '输入主题或直接发送，让 Beaver 根据你的文献库推荐主题。可指定对每篇论文提出的问题。'),
            collectionHint: uiText('Beaver compares the papers in {collection}. Say what to ask of each, or send as is.', 'Beaver 将比较「{collection}」中的论文。可指定对每篇论文提出的问题，也可直接发送。'),
            itemsHint: uiText('Beaver compares {papers}. Say what to ask of each, or send as is.', 'Beaver 将比较{papers}。可指定对每篇论文提出的问题，也可直接发送。'),
            onePaperHint: uiText('One paper isn’t enough to compare. Type @ to add more papers or a collection, or type a topic.', '至少需要两篇论文才能比较。输入 @ 添加更多论文或分类，也可输入主题。'),
        },
        completion: {
            tip: uiText('Click a citation to open the passage it cites.', '点击引用可打开对应的原文。'),
            reuse: uiText('Next time, select papers or a collection and {action}.', '下次可选中论文或分类，然后{action}。'),
            tableTip: { text: uiText('Click a cell to see the quote behind it.', '点击单元格可查看对应的原文。'), label: uiText('Open the table', '打开表格') },
            // The backend's scope note caps the first table at 12 papers.
            addPapers: {
                rows: 12,
                text: uiText('This first table compares {count} papers so it finishes quickly. Beaver can add the rest and fill them, and shows the cost first.', '为了快速查看效果，首张表仅比较了 {count} 篇论文。Beaver 可以补充其余论文并填写表格，开始前会显示费用。'),
                noCredits: uiText('This first table compares {count} papers so it finishes quickly. Filling more papers uses credits, and you have none left.', '为了快速查看效果，首张表仅比较了 {count} 篇论文。继续填写需要点数，目前没有可用点数。'),
                label: uiText('Add more papers', '添加更多论文'),
                prompt: 'Add the remaining papers to this table and fill them.',
            },
            docsUrl: `${DOCS_BASE_URL}/research-tables`,
        },
    },
    {
        key: 'annotate',
        actionId: 'builtin-color-code',
        attach: 'pdf',
        needsPapers: true,
        completion: {
            tip: uiText('For your own colors and categories,', '想自定义颜色和分类，请'),
            reuse: uiText('To annotate another PDF, open it and {action}.', '要为其他 PDF 添加批注，打开该文件并{action}。'),
            customAction: {
                label: uiText('create a custom action', '创建自定义快捷操作'),
                template: {
                    title: uiText('My annotations', '我的批注'),
                    description: uiText('Highlight a paper the way I like it.', '按我的偏好为论文添加高亮。'),
                    text: 'Highlight this document with my color scheme:\n- Yellow: the research question or central argument\n- Green: data and methods\n- Blue: main results\n- Purple: limitations and open questions\n\nHighlight only high-signal passages, and start each highlight\'s comment with its category.\n\nWhen finished, state the legend, then 1-2 sentences per color (🟨, 🟩, 🟦, 🟪) linking its most important highlights.',
                    argumentHint: uiText('Optional: what to focus on', '可选：关注重点'),
                    targets: ['attachment'],
                    category: 'annotate',
                },
            },
            docsUrl: `${DOCS_BASE_URL}/annotations`,
        },
    },
    {
        key: 'organize',
        actionId: 'builtin-tidy-up',
        attach: 'none',
        needsPapers: true,
        prompt: {
            heading: uiText('What should Beaver organize?', '你想整理哪些内容？'),
            hint: uiText('Beaver looks over your whole library. Pick a focus below, type your own, or send as is.', 'Beaver 将检查整个文献库。可从下方选择整理重点、自行输入或直接发送。'),
        },
        examples: [
            { text: uiText('File my unfiled papers into my collections', '将未分类的论文归入已有分类'), when: (shape) => shape.collectionCount >= 2 },
            { text: uiText('Tag my untagged papers', '为未标记的论文添加标签'), when: (shape) => shape.usesTags },
            { text: uiText('Fill in missing abstracts and DOIs', '补全缺失的摘要和 DOI') },
        ],
        footnote: uiText('You approve big changes before they run, and can undo any change.', '大规模修改需要你先批准。所有修改均可撤销。'),
        completion: {
            tip: uiText('Beaver can also merge duplicates, split a big collection into sub-collections, and fill in missing metadata.', 'Beaver 还可以合并重复条目、将大分类拆分为子分类，以及补全缺失的元数据。'),
            reuse: uiText('Next time, {action}.', '下次可直接{action}。'),
            docsUrl: `${DOCS_BASE_URL}/library-management`,
        },
    },
];

/** A task named as its built-in action is: its title, and its home screen button's label. */
function withActionNames(task: TaskWords): FeatureTaskDefinition {
    const action = ALL_BUILTIN_ACTIONS.find((builtin) => builtin.id === task.actionId);
    const display = action && actionDisplay(action);
    const title = display?.title ?? task.key;
    return { ...task, title, label: display?.shortTitle ?? title };
}

export const FEATURE_CREDIT_TASKS: FeatureTaskDefinition[] = TASKS.map(withActionNames);

const TASKS_BY_KEY = new Map(FEATURE_CREDIT_TASKS.map((task) => [task.key, task]));

/** The client's definition of a task, or undefined for a key it does not know. */
export function getFeatureCreditTask(key: string): FeatureTaskDefinition | undefined {
    return TASKS_BY_KEY.get(key);
}

/**
 * The examples that fit the user's library: only those without a library
 * condition while its shape is unknown.
 */
export function examplesForLibrary(task: FeatureTaskDefinition, shape: LibraryShape | null): FeatureTaskExample[] {
    return (task.examples ?? []).filter((example) => !example.when || (!!shape && example.when(shape)));
}
