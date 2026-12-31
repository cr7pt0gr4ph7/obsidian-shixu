// What the demo and the page around it (docs/website/src/pages/demo/index.astro) agree on

/** What the demo keeps in the browser is under names that start with this, followed by the version of its format */
export const DEMO_KEYS = "quiet-tasks-demo/";

/**
 * What happens to the visitor's changes:
 * - `kept`: they are saved in this browser
 * - `memory`: they are gone after a reload, because the browser lets the site save nothing
 * - `unreadable`: the same, because there is something saved that this version can't read and must not replace
 * - `failing`: the browser took earlier changes, but not the latest, e.g. because its storage is full
 * - `outdated`: another tab saved something since, so this one no longer saves
 */
export type Saving = "kept" | "memory" | "unreadable" | "failing" | "outdated";

/** The texts that the page hands to the demo, as JSON in the element `#demo-texts` */
export interface DemoTexts {
  notes: Record<Exclude<Saving, "outdated">, string>;
  /** Shown once in the app when the note alone would say too little */
  notices: { unreadable: string; failing: string };
  exportFailed: string;
}
