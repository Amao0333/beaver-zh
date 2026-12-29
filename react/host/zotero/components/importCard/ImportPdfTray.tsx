import { uiText } from '../../../../../src/utils/uiText';
import React from 'react';
import Button from '@beaver/agent-ui/primitives/Button';
import { DownloadIcon } from '@beaver/agent-ui/icons';
import { RepeatIcon } from '../../../../components/icons/icons';
import { RunArtifactOpenButton } from '../reviewChanges/RunArtifactCard';
import { getPdfsLabel, type PdfRecoveryCardModel } from '../pdfRecovery/pdfRecoveryCardModel';

/**
 * The tray under a collapsed import card: the PDFs a site's check blocked,
 * one line and one button. Get PDF(s) starts the job keyed by the card; while
 * its check runs, ↗ brings the check window forward (closing that window ends
 * the check); downloads draw their progress along the bottom edge.
 */
export const ImportPdfTray: React.FC<{ cardKey: string; model: PdfRecoveryCardModel }> = ({ cardKey, model }) => {
    if (!model.text) return null;
    const recovery = () => Zotero.Beaver.pdfRecovery;
    const fetch = model.button ? model.fetch ?? [] : [];
    const progress = model.progress && model.progress.total > 0 ? model.progress.done / model.progress.total : null;
    return (
        <div className="import-card-tray">
            <span className="import-card-tray-text" role="status">{model.text}</span>
            {model.state === 'checking' && (
                <RunArtifactOpenButton label={uiText("Show window", "显示窗口")} onClick={() => recovery()?.focus(cardKey)} />
            )}
            {fetch.length > 0 && (
                <Button
                    variant="outline"
                    rightIcon={model.button === 'get' ? DownloadIcon : RepeatIcon}
                    onClick={() => recovery()?.start(cardKey, fetch)}
                    className="flex-none whitespace-nowrap"
                >
                    {model.button === 'get' ? getPdfsLabel(fetch.length) : uiText('Try again', "重试")}
                </Button>
            )}
            {progress !== null && (
                <span
                    className="import-card-tray-progress"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                    aria-label={uiText(`${model.progress!.done} of ${model.progress!.total} PDFs done`, `已完成 ${model.progress!.done} / ${model.progress!.total} 份 PDF`)}
                />
            )}
        </div>
    );
};
