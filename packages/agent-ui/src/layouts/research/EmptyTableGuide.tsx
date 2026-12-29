import { uiText } from '../../host';
import React from "react";
import { Icon, LayersIcon, MagicWandIcon, PlayIcon, PlusSignIcon, TableIcon, TickIcon } from "../../icons";

export interface EmptyTableGuideProps {
    /** The host's Add items control (the + Items menu); absent, that step names the drop only. */
    addItems?: React.ReactNode;
    /** Opens the column editor; absent, the table already has columns and the step is left out. */
    onAddColumn?(): void;
    /** Why a column cannot be added now (the table's limits). */
    addColumnDisabledReason?: string;
    /** Opens Beaver's chat on this table; absent, that step is left out. */
    onAskBeaver?(): void;
    /** Whether the toolbar has a Fill button to name in the closing line. */
    canFill?: boolean;
    /**
     * The table's items, once it has some: the items step shows as done and
     * the guide sits beside the rows rather than in their place.
     */
    itemCount?: number;
}

interface Step {
    key: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    title: string;
    text: React.ReactNode;
    action: React.ReactNode;
    done?: boolean;
}

/**
 * How to start a table, each step with the control and icon the toolbar uses
 * for the same thing (the sources chip, + Items, + Column, Beaver's wand and
 * Fill), so the guide also teaches the toolbar. A table with no rows shows it
 * where its rows would be; a table with rows but no question shows it beside
 * them, with the items step done.
 */
export function EmptyTableGuide({
    addItems,
    onAddColumn,
    addColumnDisabledReason,
    onAskBeaver,
    canFill,
    itemCount = 0,
}: EmptyTableGuideProps): React.ReactElement {
    const hasItems = itemCount > 0;
    const steps: Step[] = [
        hasItems
            ? {
                  key: "items",
                  icon: TickIcon,
                  title: itemCount === 1 ? uiText("1 item added", "已添加 1 个条目") : uiText(`${itemCount.toLocaleString("en-US")} items added`, `已添加 ${itemCount.toLocaleString("en-US")} 个条目`),
                  text: (
                      <>
                          {uiText("Each item is a row. Add more with", "每个条目占一行。点击")}{" "}
                          <span className="rt-nowrap">
                              <Icon icon={PlusSignIcon} size={11} className="rt-empty-inline-icon" /> {uiText("Items", "条目")}
                          </span>
                          {uiText(", or drag them onto the table.", "继续添加，也可将条目拖入表格。")}
                      </>
                  ),
                  action: null,
                  done: true,
              }
            : {
                  key: "items",
                  icon: LayersIcon,
                  title: uiText("Add items", "添加条目"),
                  text: uiText("Each item from your library is a row. Drag items, a collection or a tag onto the table, or pick them.", "文库中的每个条目占一行。可以拖入条目、分类或标签，也可以手动选择。"),
                  action: addItems ?? null,
              },
    ];
    if (onAddColumn)
        steps.push({
            key: "columns",
            icon: TableIcon,
            title: uiText("Add columns", "添加列"),
            text: uiText("Each column is a question Beaver answers for every item: as text, yes / no or a category.", "每列对应一个问题。Beaver 可以针对每个条目填写文本、判断是非或选择类别。"),
            action: (
                // A disabled button shows no tooltip of its own.
                <span title={addColumnDisabledReason}>
                    <button
                        type="button"
                        className="rt-empty-action"
                        disabled={!!addColumnDisabledReason}
                        onClick={onAddColumn}
                    >
                        <Icon icon={PlusSignIcon} size={13} />
                        <span>{uiText("Column", "列")}</span>
                    </button>
                </span>
            ),
        });
    if (onAskBeaver)
        steps.push({
            key: "ask",
            icon: MagicWandIcon,
            title: uiText("Ask Beaver", "询问 Beaver"),
            text: hasItems
                ? uiText("Describe what you want to compare. Beaver suggests columns for these items.", "说明你想比较的内容，Beaver 会为这些条目推荐列。")
                : onAddColumn
                  ? uiText("Describe what you want to compare. Beaver finds the items and suggests the columns.", "说明你想比较的内容，Beaver 会查找条目并推荐列。")
                  : uiText("Describe the items you want to compare. Beaver finds them for you.", "描述你想比较的条目，Beaver 会为你查找。"),
            action: (
                <button type="button" className="rt-empty-action" onClick={onAskBeaver}>
                    <Icon icon={MagicWandIcon} size={13} />
                    <span>{uiText("Ask Beaver", "询问 Beaver")}</span>
                </button>
            ),
        });

    return (
        <div className={`rt-empty-guide${hasItems ? " rt-empty-guide-beside" : ""}`} data-empty-table-guide="">
            <div className="rt-empty-guide-inner">
                <h2 className="rt-empty-guide-title">{uiText("Start your table", "创建表格")}</h2>
                <ul className="rt-empty-steps">
                    {steps.map((step) => (
                        <li
                            key={step.key}
                            className={`rt-empty-step${step.done ? " rt-empty-step-done" : ""}`}
                            data-step={step.key}
                        >
                            <span className="rt-empty-step-icon" aria-hidden="true">
                                <Icon icon={step.icon} size={16} />
                            </span>
                            <div className="rt-empty-step-body">
                                <span className="rt-empty-step-title">{step.title}</span>
                                <span className="rt-empty-step-text">{step.text}</span>
                            </div>
                            {step.action ? <div className="rt-empty-step-action">{step.action}</div> : null}
                        </li>
                    ))}
                </ul>
                {canFill ? (
                    <p className="rt-empty-guide-foot">
                        {uiText("Then", "然后点击")} <Icon icon={PlayIcon} size={12} className="rt-empty-inline-icon" /> {uiText("Fill has Beaver answer every cell.", "让 Beaver 逐格作答。")}
                    </p>
                ) : null}
            </div>
        </div>
    );
}
