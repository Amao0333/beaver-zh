import { isAlias, isMap, parseDocument, visit } from 'yaml';
import type { ParseShareableActionResult } from '../types/actionShare';
import { uiText } from '../../src/utils/uiText';

export const MAX_SKILL_BYTES = 64 * 1024;

/** Import only the prompt. No paths, tool grants, model overrides or executable hooks. */
export function parseSkillFile(bytes: Uint8Array): ParseShareableActionResult {
    if (bytes.length > MAX_SKILL_BYTES) {
        return { ok: false, error: uiText('SKILL.md exceeds 64 KiB.', 'SKILL.md 超过 64 KiB。') };
    }
    let source: string;
    try {
        source = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n');
    } catch {
        return { ok: false, error: uiText('Save SKILL.md as UTF-8.', '请将 SKILL.md 保存为 UTF-8 编码。') };
    }
    const parts = /^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(source);
    if (!parts || source.includes('\0')) {
        return { ok: false, error: uiText('Start SKILL.md with YAML between two --- lines.', 'SKILL.md 开头需要用两行 --- 包围 YAML 信息。') };
    }
    let name: unknown;
    let description: unknown;
    try {
        const doc = parseDocument(parts[1], { schema: 'failsafe', resolveKnownTags: false });
        if (doc.errors.length || doc.warnings.length || !isMap(doc.contents)) throw new Error();
        // Never expand aliases or interpret tags, even in ignored metadata.
        visit(doc, { Node(_, node) { if (isAlias(node) || node.tag) throw new Error(); } });
        name = doc.get('name');
        description = doc.get('description');
    } catch {
        return { ok: false, error: uiText('Check the YAML in SKILL.md. Tags and aliases are unsupported.', '请检查 SKILL.md 的 YAML 格式。请勿使用标签或别名。') };
    }
    if (typeof name !== 'string' || name.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
        return { ok: false, error: uiText('Use a name of 1–64 lowercase letters or digits, optionally separated by hyphens.', 'name 需为 1 至 64 个小写英文字母或数字，单词之间可用短横线连接。') };
    }
    if (typeof description !== 'string' || !description.trim() || description.trim().length > 1024) {
        return { ok: false, error: uiText('Provide a description of 1–1,024 characters.', '请填写 description，长度为 1 至 1024 个字符。') };
    }
    const text = source.slice(parts[0].length).trim();
    if (!text || text.length > 12000) {
        return { ok: false, error: uiText('Action prompts must contain 1–12,000 characters.', 'Skill 正文需要 1 至 12000 个字符，请检查或精简内容。') };
    }
    // Beaver resolves these placeholders at send time and may attach library items.
    if (/\{\{\w+\}\}/.test(text)) {
        return { ok: false, error: uiText('Remove {{variables}} before importing. They can attach library items.', '请先移除 {{变量}} 占位符，避免发送时自动附加文献。') };
    }
    return {
        ok: true,
        action: { id: '', name, title: name, description: description.trim().replace(/\s+/g, ' '), text, targets: ['global'] },
    };
}
