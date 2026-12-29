import { uiText } from '../../../src/utils/uiText';
import React from 'react';

const citationBadge: React.CSSProperties = {
    fontSize: '0.85em',
    paddingLeft: '0.35em',
    paddingRight: '0.35em',
    borderRadius: '0.25em',
    border: '1px solid',
    fontWeight: 500,
};

const green: React.CSSProperties = {
    ...citationBadge,
    background: 'var(--tag-green-quinary)',
    borderColor: 'var(--tag-green-tertiary)',
    color: 'var(--tag-green-primary)',
};

const gray: React.CSSProperties = {
    ...citationBadge,
    background: 'var(--fill-quinary)',
    borderColor: 'var(--fill-quinary)',
    color: 'var(--fill-secondary)',
};

const blue: React.CSSProperties = {
    ...citationBadge,
    background: 'var(--tag-blue-quinary)',
    borderColor: 'var(--tag-blue-tertiary)',
    color: 'var(--tag-blue)',
};

export const CitationTipContent: React.FC = () => (
    <div className="text-base font-color-secondary" style={{ lineHeight: '1.6' }}>
        {uiText("Beaver cites sources from your library and beyond.", "Beaver 会引用文献库内外的资料。")}
        <br />
        <span style={gray}>1</span> {uiText("points to an item in your library.", "指向文献库中的条目。")}
        <br />
        <span style={green}>2</span> {uiText("opens your PDF and highlights the exact passage it's based on.", "会打开 PDF 并高亮对应原文。")}
        <br />
        <span style={blue}>3</span> {uiText("is an external reference you can explore or import to your library.", "是外部参考文献，可查看详情或导入文献库。")}
    </div>
);
