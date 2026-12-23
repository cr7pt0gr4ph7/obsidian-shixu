// Usage hints: what the settings keep about them (data.json). The events themselves are never saved.

/** Why a hint was turned off for good: "Don't show again", its feature is known, or it was shown often enough */
export type HintDisabled = "user" | "known" | "exhausted";

/** What is saved about one hint */
export interface SavedHintState {
  disabled?: HintDisabled;
  /** Times the hint was shown, over all sessions */
  shownCount?: number;
  /** When it was last shown (ISO date and time) */
  lastShown?: string;
}

/** The `hints` setting */
export interface HintSettings {
  /** "Show usage hints" */
  enabled: boolean;
  /** Per hint id; hints never shown and never turned off have no entry */
  state: Record<string, SavedHintState>;
}

export const DEFAULT_HINT_SETTINGS: HintSettings = { enabled: true, state: {} };

const DISABLED: readonly HintDisabled[] = ["user", "known", "exhausted"];

/** The `hints` setting as saved, with unknown or broken values dropped */
// @tg: implements:: [[openspec:usage-hints#Hint statuses]] {confidence: partial}
export function normalizeHintSettings(saved: unknown): HintSettings {
  const raw = saved && typeof saved === "object" ? (saved as Record<string, unknown>) : {};
  const state: Record<string, SavedHintState> = {};
  const savedState = raw.state && typeof raw.state === "object" ? (raw.state as Record<string, unknown>) : {};
  for (const [id, value] of Object.entries(savedState)) {
    if (!value || typeof value !== "object") continue;
    const v = value as Record<string, unknown>;
    const entry: SavedHintState = {};
    if (DISABLED.includes(v.disabled as HintDisabled)) entry.disabled = v.disabled as HintDisabled;
    if (typeof v.shownCount === "number" && v.shownCount > 0) entry.shownCount = Math.floor(v.shownCount);
    if (typeof v.lastShown === "string") entry.lastShown = v.lastShown;
    if (Object.keys(entry).length) state[id] = entry;
  }
  return { enabled: raw.enabled !== false, state };
}
