// The languages of quick-add parsing, apart from the parser so that the settings can use them without loading it

/** Languages that can be enabled for quick-add parsing */
export type QuickAddLang = "zh" | "en" | "de";
export const QUICK_ADD_LANGS: QuickAddLang[] = ["zh", "en", "de"];
/** Languages enabled when the setting was never saved (German is opt-in) */
export const DEFAULT_QUICK_ADD_LANGS: QuickAddLang[] = ["zh", "en"];
