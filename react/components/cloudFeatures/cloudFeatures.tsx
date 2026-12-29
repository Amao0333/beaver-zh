import { uiText } from '../../../src/utils/uiText';
import React from 'react';
import { Icon, PdfIcon, BookSearchIcon } from '../icons/icons';
import { ExternalLink } from '../preferences/components/SettingsElements';
import { formatPlanTier } from '../../utils/billingPlans';

/**
 * Copy shared by every surface that asks for cloud consent (the welcome popup
 * and the Search & Files banner), so the two never drift apart. The consent
 * covers full-text search; OCR of scanned PDFs has its own consent.
 */
export const CLOUD_FEATURES = [
    {
        icon: BookSearchIcon,
        title: uiText("Search inside every PDF and EPUB", "搜索所有 PDF 和 EPUB 的正文"),
        description: uiText("Full-text search finds passages across your whole library.", "利用全文搜索，在整个文献库中查找相关段落。"),
    },
];

export const CLOUD_FEATURES_TITLE = uiText("Full-text search", "全文搜索");

/** The disclosure sentence: what leaves the computer once consent is given. */
export function cloudFeaturesDisclosure(productName: string): string {
    return uiText(`${productName} supports full-text search across every PDF. `
        + 'It runs in the cloud, so Beaver uploads extracted attachment text from all attachments.',
        `${productName} 支持对所有 PDF 进行全文搜索。此功能在云端运行，Beaver 会上传从所有附件中提取的文本。`);
}

/** Attribution for Beaver's OCR engine, shown wherever OCR is offered. */
export const OCR_CREDIT_URL = 'https://www.datalab.to';

/** "Powered by Datalab" credit line. */
export function OcrCredit(props: { className?: string }): React.ReactElement {
    return (
        <span className={props.className ?? 'text-sm font-color-tertiary'}>
            {uiText('Powered by ', '由 ')}<ExternalLink href={OCR_CREDIT_URL}>Datalab</ExternalLink>{uiText('', ' 提供技术支持')}
        </span>
    );
}

/**
 * Title of the OCR consent card, naming the plan that includes OCR so the user
 * sees what their subscription gives them: 'plus_max' → "Beaver Plus Max now
 * includes OCR". Accounts without a credit plan get the plain name.
 */
export function ocrConsentCardTitle(creditPlan: string | null): string {
    const plan = `Beaver${creditPlan ? ` ${formatPlanTier(creditPlan)}` : ''}`;
    return uiText(`${plan} now includes OCR`, `${plan} 现已支持 OCR`);
}

/**
 * What leaves the computer once the OCR upload consent is given, and how long
 * it is kept. It covers any scan Beaver reads; the page limit is stated beside
 * it, as what OCR can do, so the consent does not read as limited to it. The
 * retention promises here are enforced by the backend's OCR storage rules and
 * must change with them.
 */
export const OCR_CONSENT_DISCLOSURE = uiText(
    'To read a scanned PDF, Beaver temporarily uploads the file to its OCR service. '
    + 'Beaver deletes the uploaded PDF after processing and stores the extracted text on its servers for reuse. '
    + 'It deletes the text when you turn OCR off or after 6 months without use. '
    + 'Your original Zotero file is unchanged.',
    '为读取扫描版 PDF，Beaver 会将文件临时上传到 OCR 服务。处理完成后，Beaver 会删除上传的 PDF，并在服务器上保存提取的文本供后续使用。关闭 OCR 或连续 6 个月未使用后，文本会被删除。Zotero 中的原始文件不会改变。',
);

/** The help page on scanned PDFs: what OCR does, what it doesn't, and what is stored. */
export const OCR_HELP_URL = 'https://www.beaverapp.ai/docs/scanned-pdfs';

/** "How Beaver handles scans", opening the help page in the browser. */
export function OcrHelpLink(): React.ReactElement {
    return <ExternalLink href={OCR_HELP_URL} className="text-sm">{uiText('How Beaver handles scans', 'Beaver 如何处理扫描件')}</ExternalLink>;
}

const formatPages = (maxPages: number) => uiText(`${maxPages.toLocaleString()} pages`, `${maxPages.toLocaleString()} 页`);

/** The page limit as a sentence of its own, for the "Read scanned PDFs" setting. */
export function ocrPageLimitSentence(maxPages: number | null): string | null {
    return maxPages ? uiText(`Works for scans of up to ${formatPages(maxPages)}.`, `支持不超过 ${maxPages.toLocaleString()} 页的扫描件。`) : null;
}

/** The OCR feature row, as the cloud feature rows look, with the page limit. */
export function OcrFeatureRow(props: { maxPages: number | null }): React.ReactElement {
    const scans = props.maxPages ? uiText(`scans of up to ${formatPages(props.maxPages)}`, `扫描件最多 ${formatPages(props.maxPages)}`) : uiText('scans and image-only PDFs', "扫描件和纯图片 PDF");
    return <FeatureRow
        icon={PdfIcon}
        title={uiText("Read scanned PDFs", "读取扫描版 PDF")}
        description={uiText(`OCR lets Beaver read, cite and annotate ${scans}.`, `借助 OCR，Beaver 可以阅读、引用和批注${props.maxPages ? `不超过 ${props.maxPages.toLocaleString()} 页的扫描件` : '扫描件和纯图片 PDF'}。`)}
        credit
    />;
}

/** Optional plan eyebrow above a large title. */
export function CloudFeaturesHeader(props: { eyebrow?: string; title: string; titleClassName?: string }): React.ReactElement {
    return (
        <div className="display-flex flex-col gap-05 w-full">
            {props.eyebrow && (
                <span className="text-base font-medium font-color-secondary">
                    {props.eyebrow}
                </span>
            )}
            <div className={`font-color-primary font-semibold ${props.titleClassName ?? 'text-xl'}`}>{props.title}</div>
        </div>
    );
}

/** One feature as a tinted card. */
function FeatureRow(props: {
    icon: typeof PdfIcon;
    title: string;
    description: string;
    credit?: boolean;
}): React.ReactElement {
    return (
        <div
            className="display-flex flex-row gap-3 items-start p-2"
            style={{ background: 'var(--fill-senary)', borderRadius: '6px' }}
        >
            <div className="flex-shrink-0 mt-020">
                <Icon icon={props.icon} className="scale-12 font-color-secondary" />
            </div>
            <div className="display-flex flex-col gap-0">
                <span className="font-color-primary text-base font-medium">{props.title}</span>
                <span className="font-color-secondary text-sm">{props.description}</span>
                {props.credit && <OcrCredit />}
            </div>
        </div>
    );
}

/** The cloud feature rows, one tinted card each. */
export function CloudFeatureList(): React.ReactElement {
    return (
        <div className="display-flex flex-col gap-2">
            {CLOUD_FEATURES.map((feature) => <FeatureRow key={feature.title} {...feature} />)}
        </div>
    );
}
