import { config } from "../../package.json";

/** Display language is local to this plugin; it never changes the language sent to a model. */
export type UiLanguage = "zh-CN" | "en-US" | "auto";

export function normalizeUiLanguage(value: unknown): UiLanguage {
    return value === "en-US" || value === "auto" ? value : "zh-CN";
}

export function resolveUiLanguage(choice: UiLanguage, locale?: string): Exclude<UiLanguage, "auto"> {
    if (choice !== "auto") return choice;
    return /^zh(?:[-_]|$)/i.test(locale ?? "") ? "zh-CN" : "en-US";
}

// Take one snapshot per bundle: some labels are initialized at import time.
// Host-free consumers (tests/export) use the original English strings.
function startupLanguage() {
    if (typeof Zotero === "undefined" || !Zotero.Prefs?.get) return "en-US";
    const value = Zotero.Prefs.get(`${config.prefsPrefix}.uiLanguage`, true);
    // Without registered plugin defaults (e.g. a standalone renderer), follow the host.
    const choice = typeof value === "string" ? normalizeUiLanguage(value) : "auto";
    return resolveUiLanguage(choice, Zotero.locale);
}

export const uiLocale = startupLanguage();

export function uiText(english: string, chinese: string): string {
    return uiLocale === "zh-CN" ? chinese : english;
}
