// What the web app on a folder and the page around it (docs/website/src/pages/app/index.astro) agree on

/** What the app keeps in the browser is under names that start with this, then the vault's id */
export const APP_KEYS = "quiet-tasks-app";

/** Why a vault is shown, but nothing can be changed in it */
export type ReadOnlyReason = "newer" | "format" | "settings" | "unknownVersion";
/** Why a vault is not opened at all */
export type Refusal = "notAVault" | "configFolder" | "backup" | "formerPlugin" | "denied" | "gone" | "failed";
/** What the user should know before a vault opens */
export type Warning = "older" | "newerMinor" | "recentlyUsed" | "noSettings";

/**
 * The texts that the page hands to the app, as JSON in the element `#app-texts`. `{vault}`, `{installed}` and `{app}` stand
 * for the name of the vault, the version of the plugin in it and that of the app
 */
export interface AppTexts {
  open: string;
  openVault: string;
  forget: string;
  forgetVault: string;
  opening: string;
  /** `{done}` and `{all}` stand for numbers of notes */
  progress: string;
  refused: Record<Refusal, string>;
  warnings: Record<Warning, string>;
  readOnly: Record<ReadOnlyReason, string>;
  /** In the bar */
  notes: { editing: string; readOnly: string; saving: string };
  lost: { permission: string; gone: string; allow: string; retry: string; failed: string };
  settingsNotSaved: string;
  /** `{files}` stands for paths */
  linksLeft: string;
  /** `{change}` stands for the undo step */
  halfSaved: string;
  halfSavedKept: string;
}

/** `fill("Open {vault}", { vault: "Notes" })` */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}
