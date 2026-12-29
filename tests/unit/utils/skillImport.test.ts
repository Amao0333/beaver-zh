import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_SKILL_BYTES, parseSkillFile } from '../../../react/utils/skillImport';

const encode = (text: string) => new TextEncoder().encode(text);

describe('SKILL.md to a local chat action', () => {
    it('accepts the example shipped with the fork as /paper-check', () => {
        const input = readFileSync(new URL('../../../examples/paper-check/SKILL.md', import.meta.url));
        expect(parseSkillFile(input)).toMatchObject({
            ok: true,
            action: { name: 'paper-check', text: expect.stringContaining('待核实') },
        });
    });

    it('keeps the Markdown body and folded description, ignoring model, tool and hook metadata', () => {
        const file = [
            '\uFEFF---', 'name: paper-check', 'description: >-', '  核实论文', '  的证据',
            'model: another-provider', 'allowed-tools: Shell', 'hooks: [ignored]', '---',
            '# 阅读任务', '保留单位。', '---', '标出页码。',
        ].join('\r\n');
        expect(parseSkillFile(encode(file))).toEqual({
            ok: true,
            action: {
                id: '', name: 'paper-check', title: 'paper-check', targets: ['global'],
                description: '核实论文 的证据', text: '# 阅读任务\n保留单位。\n---\n标出页码。',
            },
        });
    });

    it.each([
        'No header', '---\nname: no-end\ndescription: missing',
        '---\nname: invalid/command\ndescription: bad\n---\nHello',
        '---\nname: a\nname: b\ndescription: bad\n---\nHello',
        '---\nname: a\ndescription: !command read\n---\nHello',
        '---\nname: &anchor a\ndescription: *anchor\n---\nHello',
        '---\nname: a\ndescription: [list]\n---\nHello',
        '---\nname: a\ndescription: blank\n---\n  ',
        '---\nname: a\ndescription: item\n---\n{{selected_items}}',
        '---\nname: a\ndescription: long\n---\n' + 'x'.repeat(12001),
    ])('rejects invalid or unsafe content #%#', input => {
        expect(parseSkillFile(encode(input)).ok).toBe(false);
    });

    it('rejects malformed UTF-8 and oversize files', () => {
        expect(parseSkillFile(new Uint8Array([0xff])).ok).toBe(false);
        expect(parseSkillFile(new Uint8Array(MAX_SKILL_BYTES + 1)).ok).toBe(false);
    });
});
