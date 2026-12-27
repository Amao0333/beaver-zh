import React, { useMemo } from "react";
import { SectionLabel, SettingsGroup, SettingsRow } from "./components/SettingsElements";
import { usePreference } from "../../hooks/usePreference";
import { getPref, setPref } from "../../../src/utils/prefs";
import { PREFERRED_LANGUAGE_TAGS, getZoteroLocale, languageDisplayName } from "../../../src/utils/preferredLanguage";
import { uiLocale, uiText } from "../../../src/utils/uiText";

const chineseNames = uiLocale === 'zh-CN' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['zh-CN'], { type: 'language' }) : null;

function displayLanguage(tag: string): string {
    if (chineseNames) {
        if (tag === 'zh-CN') return '简体中文';
        if (tag === 'zh-TW') return '繁体中文';
        try { return chineseNames.of(tag) ?? tag; } catch { /* Unknown saved tag. */ }
    }
    return languageDisplayName(tag);
}

type LanguageOption = { tag: string; name: string };

const byName = (a: LanguageOption, b: LanguageOption) => a.name.localeCompare(b.name, uiLocale);

let listedOptions: LanguageOption[] | undefined;

/** The offered languages, named and sorted once. */
function getListedOptions(): LanguageOption[] {
    listedOptions ??= PREFERRED_LANGUAGE_TAGS
        .map((tag) => ({ tag, name: displayLanguage(tag) }))
        .sort(byName);
    return listedOptions;
}

/** The language for replies to actions run without a typed message. Empty follows Zotero. */
const PreferredLanguageSetting: React.FC = () => {
    const [language, setLanguage] = usePreference(() => getPref('preferredLanguage') || '');

    const zoteroLocale = getZoteroLocale();
    // A saved tag outside the list (set elsewhere) stays selectable, with its
    // tag shown so it is not mistaken for the listed language of that name.
    const options = useMemo(() => {
        const listed = getListedOptions();
        if (!language || PREFERRED_LANGUAGE_TAGS.includes(language)) return listed;
        return [...listed, { tag: language, name: `${displayLanguage(language)} (${language})` }].sort(byName);
    }, [language]);

    const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const next = event.target.value;
        setLanguage(next);
        if (next !== getPref('preferredLanguage')) setPref('preferredLanguage', next);
    };

    return (
        <>
            <SectionLabel>{uiText("Language", "语言")}</SectionLabel>
            <SettingsGroup>
                <SettingsRow
                    title={uiText("Language for Actions", "快捷操作语言")}
                    description={uiText("This language is only used when you run an action without typing a message, including for notes or comments created by Beaver. When you type a message, Beaver follows the language you write in.", "此语言仅在你未输入消息就运行快捷操作时使用，也包括 Beaver 创建的笔记或评论。当你输入消息时，Beaver 会跟随你使用的语言。")}
                    control={
                        <select
                            id="beaver-preferred-language"
                            value={language}
                            onChange={handleChange}
                            className="py-1 px-2 border preference-input text-sm"
                            style={{ margin: 0, maxWidth: '220px' }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <option value="">
                                {zoteroLocale ? uiText(`Same as Zotero: ${displayLanguage(zoteroLocale)}`, `与 Zotero 相同：${displayLanguage(zoteroLocale)}`) : uiText('Same as Zotero', '与 Zotero 相同')}
                            </option>
                            {options.map(({ tag, name }) => (
                                <option key={tag} value={tag}>{name}</option>
                            ))}
                        </select>
                    }
                />
            </SettingsGroup>
        </>
    );
};

export default PreferredLanguageSetting;
