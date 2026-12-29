/**
 * What the research table shows for each cell, column and row, as pure rules
 * over the spec: which inline tags a cell carries, the badges on a column
 * header, which rows are new, and what the cell inspector says.
 *
 * Nothing here renders or reads a store. The components in this folder draw
 * these answers; the rules live apart so they can be read and tested whole.
 */

import { uiText } from '../../host';
import {
    isFillableColumn,
    staleReason,
    type AnsweredCell,
    type Cell,
    type Column,
    type Evidence,
    type NotReportedCell,
    type ReplacedCell,
    type Row,
    type TableSpec,
} from "@beaver/agent-core/layouts/table";
import { formatPdfPages } from "@beaver/agent-core/citations/pageDisplay";
import { evidencePdfPages, hasPdfPages } from "@beaver/agent-core/layouts/tableCitations";
import { cellsToFill } from "@beaver/agent-core/layouts/tableFill";
import type { TableFillCells } from "@beaver/agent-core/protocol/tableFillProtocol";

export { researchColumns, type ResearchColumns } from "@beaver/agent-core/layouts/table";

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------

/**
 * What the host found out about one of the table's documents: its file name
 * and kind. A table stores only document ids, so the host looks these up when
 * the table is shown and hands them in; without them the view says "the
 * document" and labels passages without pages generically.
 */
export interface TableDocumentInfo {
    /** The file name, or the attachment's title. */
    name: string;
    /** `pdf`, `epub`, `snapshot`, `text`, …; absent when unknown. */
    kind?: string;
}

export type TableDocuments = ReadonlyMap<string, TableDocumentInfo>;

/** "the PDF", "the EPUB", "the snapshot" or "the document". */
export function documentNoun(kind: string | undefined): string {
    switch (kind) {
        case "pdf":
            return uiText("the PDF", "PDF");
        case "epub":
            return uiText("the EPUB", "EPUB");
        case "snapshot":
            return uiText("the snapshot", "网页快照");
        default:
            return uiText("the document", "文档");
    }
}

/** "PDF", "EPUB", "snapshot" or "document", for a verb ("Open PDF"). */
export function documentKindLabel(kind: string | undefined): string {
    switch (kind) {
        case "pdf":
            return "PDF";
        case "epub":
            return "EPUB";
        case "snapshot":
            return uiText("snapshot", "网页快照");
        default:
            return uiText("document", "文档");
    }
}

// ---------------------------------------------------------------------------
// Cell state and tags
// ---------------------------------------------------------------------------

/**
 * What a cell reads as: `pending` (unattempted, left blank), an answer,
 * "Not reported", a cell the user cleared, or a failed answer.
 */
export type CellState =
    | "pending"
    | "answered"
    | "not_reported"
    | "cleared"
    | "failed";

export function cellState(cell: Cell | undefined): CellState {
    if (!cell) return "pending";
    return cell.outcome;
}

/** One inline tag after a cell's text. */
export type CellTag =
    /** An evidence entry: `evidence` indexes `cell.evidence`. */
    | { kind: "page"; evidence: number }
    /** A model answer read from the title and abstract. */
    | { kind: "abstract" }
    /** The question (or, for a model cell, the row's document) changed since. */
    | { kind: "stale"; reason: "question" | "document" }
    /** A user cell. */
    | { kind: "edited" }
    /** A model answer read from a document that cites no passage. */
    | { kind: "no_passage" };

/**
 * The tags a cell shows, in reading order: Out of date, Edited, the page
 * tags, Abstract only, No passage.
 *
 * - A model cell shows a page tag per evidence entry. An answer read from a
 *   document with no evidence shows No passage; a blank (Not reported) shows
 *   its closest passages and never No passage.
 * - A model answer or blank read from title and abstract shows Abstract only.
 * - A user cell shows Edited and never page tags: its evidence is Beaver's
 *   earlier answer, shown in the inspector.
 * - Out of date follows `staleReason`: a model cell when its question or its
 *   row's document changed, a user cell only when its question changed.
 * - An unattempted or failed cell shows none.
 */
export function cellTags(row: Pick<Row, "documents">, cell: Cell | undefined): CellTag[] {
    if (!cell || cell.outcome === "failed") return [];
    if (cell.provenance === "system") return [];
    const tags: CellTag[] = [];
    const stale = staleReason(row, cell);
    if (stale) tags.push({ kind: "stale", reason: stale });
    if (cell.provenance === "user") {
        tags.push({ kind: "edited" });
        return tags;
    }
    const evidence = cell.evidence ?? [];
    evidence.forEach((_, index) => tags.push({ kind: "page", evidence: index }));
    const fromDocuments = (cell.documents?.length ?? 0) > 0;
    if (!fromDocuments) tags.push({ kind: "abstract" });
    else if (cell.outcome === "answered" && evidence.length === 0)
        tags.push({ kind: "no_passage" });
    return tags;
}

/** The definition a status tag's tooltip gives. */
export function tagDefinition(
    tag: Exclude<CellTag, { kind: "page" }>,
    cell: Cell | undefined,
): string {
    switch (tag.kind) {
        case "abstract":
            return uiText("Answered from title and abstract. No full text was read.", "根据标题和摘要回答，未读取全文。");
        case "no_passage":
            return uiText("The answer cited no passage. Check it before relying on it.", "此回答未引用原文，请核实后再采用。");
        case "edited":
            if (cell?.outcome === "cleared")
                return uiText("You cleared this cell. Fills never change it.", "你已清空此格。再次填充时会保留空白。");
            if (cell?.outcome === "not_reported")
                return uiText("You marked this Not reported. Fills never change it.", "你已标记为“未报告”。再次填充时会保留此标记。");
            return uiText("You edited this answer. Fills never change it.", "你已编辑此回答。再次填充时会保留你的修改。");
        case "stale":
            if (cell?.provenance === "user")
                return uiText("The question changed after your edit.", "你编辑回答后，问题已更改。");
            return tag.reason === "document"
                ? uiText("The item's document changed after this answer was written. The next Fill updates it.", "生成此回答后，条目文档已更改。下次填充时将更新。")
                : uiText("The question changed after this answer was written. The next Fill updates it.", "生成此回答后，问题已更改。下次填充时将更新。");
    }
}

/**
 * The label of an evidence entry's tag: its page ("p. 14", the printed label
 * when the host knows it) for a passage on a page, else "Passage", numbered
 * when the cell cites several. EPUB and snapshot passages have no pages a
 * reader would recognise.
 */
export function evidenceTagLabel(
    evidence: Partial<Pick<Evidence, "page" | "cited_pages" | "locator">>,
    index: number,
    count: number,
    options: { kind?: string; display?: string; style?: "compact" | "prose" } = {},
): string {
    if (options.kind === "pdf" || (options.kind == null && hasPdfPages(evidence))) {
        // The citation view includes any host-resolved labels. Rows without
        // a citation can still display the passage's stored PDF metadata.
        if (options.display) return options.display;
        const { pages, labels } = evidencePdfPages(evidence);
        const display = formatPdfPages(pages, labels, options.style);
        if (display) return display;
    }
    return count > 1 ? uiText(`Passage ${index + 1}`, `原文片段 ${index + 1}`) : uiText("Passage", "原文片段");
}

// ---------------------------------------------------------------------------
// Columns and rows
// ---------------------------------------------------------------------------

/** The paper column's header, whatever the spec calls it. */
export const PAPER_HEADER = "Item";

/** Where a dragged or menu-moved column lands: before a column in view, or after one. */
export type ColumnDrop = { before: string } | { after: string };

/**
 * Where a question column dropped beside another lands, as the `after` of a
 * column move: after `drop.after`, or just before `drop.before`, that is,
 * after the question before it (null when it is the first). `questions` is
 * the table's order, hidden columns included, which keep their places.
 */
export function moveAfter(
    questions: readonly Column[],
    columnId: string,
    drop: ColumnDrop,
): string | null {
    if ("after" in drop) return drop.after;
    const rest = questions.filter((column) => column.id !== columnId);
    const at = rest.findIndex((column) => column.id === drop.before);
    return at > 0 ? rest[at - 1].id : null;
}

/** A sort order in words: "A → Z", or "oldest first" for the year. */
export function sortOrderLabel(direction: "asc" | "desc", year: boolean): string {
    if (year) return direction === "asc" ? uiText("oldest first", "从早到晚") : uiText("newest first", "从晚到早");
    return direction === "asc" ? "A → Z" : "Z → A";
}

// ---------------------------------------------------------------------------
// A running fill
// ---------------------------------------------------------------------------

/** A running fill's work in one row: the columns it writes, and whether it is answering them now. */
export interface RowFill {
    columns: readonly string[];
    active: boolean;
}

/** How a running fill touches a cell: waiting its turn, or being answered now. */
export type CellFill = "queued" | "active";

/** A running fill's cells by row, from the job's groups. */
export function rowFills(groups: readonly TableFillCells[] | undefined): ReadonlyMap<string, RowFill> {
    const fills = new Map<string, RowFill>();
    for (const { columns, queued, active } of groups ?? []) {
        for (const row of queued) fills.set(row, { columns, active: false });
        for (const row of active) fills.set(row, { columns, active: true });
    }
    return fills;
}

export function cellFill(fill: RowFill | undefined, columnId: string): CellFill | undefined {
    if (!fill?.columns.includes(columnId)) return undefined;
    return fill.active ? "active" : "queued";
}

/** A column's pending-work badges. */
export interface ColumnBadges {
    /**
     * Cells to fill in a column nothing has been written into yet ("New");
     * 0 when the column has answers or nothing to fill.
     */
    newCells: number;
    /** Model answers that are out of date (the "⟳ N" badge). */
    staleCells: number;
    /** What made them so, when there are any. */
    staleReason?: "question" | "document" | "mixed";
}

/**
 * The badges a question column's header carries. "New" on a fillable column
 * with no cell written in any row, counting the cells a fill of the column
 * would answer. The stale count covers model cells only: a user cell is never
 * filled, so its staleness is the cell's own note, not pending work.
 */
export function columnBadges(spec: TableSpec, column: Column): ColumnBadges {
    let written = false;
    let staleCells = 0;
    let question = false;
    let document = false;
    for (const row of spec.rows) {
        const cell = row.cells[column.id];
        if (!cell) continue;
        written = true;
        if (cell.provenance !== "model") continue;
        const reason = staleReason(row, cell);
        if (!reason) continue;
        staleCells += 1;
        if (reason === "question") question = true;
        else document = true;
    }
    const newCells =
        !written && isFillableColumn(column)
            ? cellsToFill(spec, { columns: [column.id] }).length
            : 0;
    return {
        newCells,
        staleCells,
        ...(staleCells
            ? { staleReason: question && document ? "mixed" : question ? "question" : "document" }
            : {}),
    };
}

export function newBadgeText(cells: number): string {
    return uiText(`New column: ${cells} ${cells === 1 ? "cell" : "cells"} to fill`, `新列有 ${cells} 个单元格待填充`);
}

export function staleBadgeText(
    cells: number,
    reason: ColumnBadges["staleReason"],
): string {
    const what =
        reason === "document"
            ? uiText("the item's document", "条目的文档")
            : reason === "mixed"
              ? uiText("the question or the item's document", "问题或条目的文档")
              : uiText("the question", "问题");
    return cells === 1
        ? uiText(`1 answer is out of date: ${what} changed after it was written. Fill to update it.`, `${what}已更改，1 个回答已过期。请重新填充以更新。`)
        : uiText(`${cells} answers are out of date: ${what} changed after they were written. Fill to update them.`, `${what}已更改，${cells} 个回答已过期。请重新填充以更新。`);
}

/**
 * A row added since the last fill: the table has questions and none of them
 * has a cell written in the row (`PendingWork.new_rows`). A row whose fill
 * failed was attempted, so it is not new.
 */
export function isNewRow(spec: TableSpec, row: Row): boolean {
    if (row.failure) return false;
    const fillable = spec.columns.filter(isFillableColumn);
    return fillable.length > 0 && !fillable.some((column) => row.cells[column.id] !== undefined);
}

// ---------------------------------------------------------------------------
// The cell inspector
// ---------------------------------------------------------------------------

/** A model answer or blank as the inspector lays it out. */
export interface InspectorAnswer {
    outcome: "answered" | "not_reported";
    cell: AnsweredCell | NotReportedCell | ReplacedCell;
    /** Read from the title and abstract alone: no document. */
    fromAbstract: boolean;
    reasoning?: string;
    evidence: Evidence[];
    /** Set when the answer is out of date, and why. */
    stale?: "question" | "document";
}

/** What the inspector says about one cell, by kind. */
export type InspectorContent =
    /** Unattempted. */
    | { kind: "pending" }
    /** A failed answer (kept in the spec; nothing in v1 writes one). */
    | { kind: "failed"; message: string }
    /** Beaver's answer or blank. */
    | { kind: "model"; answer: InspectorAnswer }
    /**
     * The user's answer, "Not reported" or cleared cell, with the note they
     * left and Beaver's earlier answer from `replaced` when there is one.
     */
    | {
          kind: "user";
          outcome: "answered" | "not_reported" | "cleared";
          cell: Cell;
          note?: string;
          /** The question changed after the user's edit. */
          stale: boolean;
          replaced?: InspectorAnswer;
      }
    /** A cell the producer owns (reference, year): not inspected. */
    | { kind: "system"; cell: Cell };

function answerOf(
    row: Pick<Row, "documents">,
    cell: AnsweredCell | NotReportedCell | ReplacedCell,
): InspectorAnswer {
    const stale = staleReason(row, cell as Cell);
    return {
        outcome: cell.outcome,
        cell,
        fromAbstract: (cell.documents?.length ?? 0) === 0,
        ...(cell.reasoning ? { reasoning: cell.reasoning } : {}),
        evidence: cell.evidence ?? [],
        ...(stale ? { stale } : {}),
    };
}

export function inspectorContent(row: Row, column: Column): InspectorContent {
    const cell = row.cells[column.id];
    if (!cell) return { kind: "pending" };
    if (cell.outcome === "failed") return { kind: "failed", message: cell.error };
    if (cell.provenance === "system") return { kind: "system", cell };
    if (cell.provenance === "user") {
        // The question a user cell went stale on is the one its `replaced`
        // answered too; the engine marks both, and a cell written before it
        // did is read the same way.
        const replaced =
            cell.replaced && cell.stale && !cell.replaced.stale
                ? { ...cell.replaced, stale: true as const }
                : cell.replaced;
        // A user cell's own staleness is the question alone; its `replaced`
        // is judged as the model cell it was, against the row's document.
        return {
            kind: "user",
            outcome: cell.outcome,
            cell,
            ...(cell.outcome !== "cleared" && cell.reasoning ? { note: cell.reasoning } : {}),
            stale: !!cell.stale,
            ...(replaced ? { replaced: answerOf(row, replaced) } : {}),
        };
    }
    return { kind: "model", answer: answerOf(row, cell) };
}

/**
 * The inspector's document line: what the row's answers are read from.
 * Undefined name when the host has not looked the document up.
 */
export function rowDocumentLine(
    row: Pick<Row, "documents">,
    documents?: TableDocuments,
): string {
    const id = row.documents?.[0];
    if (!id) return uiText("No document. Answers in this row come from the title and abstract.", "没有文档。此行将根据标题和摘要作答。");
    const info = documents?.get(id);
    return info ? uiText(`Read from ${info.name}`, `读取自${info.name}`) : uiText(`Read from ${documentNoun(undefined)}`, `读取自${documentNoun(undefined)}`);
}
