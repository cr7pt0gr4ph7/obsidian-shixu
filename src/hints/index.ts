// Usage hints: the plugin's hint manager, reachable from feature code without passing the plugin around.
// The plugin sets it on load (`plugin.hints`) and clears it on unload; without one, events go nowhere.

import type { HintEventMap, HintEventName } from "./events";
import type { HintPlacement } from "./definitions";
import type { HintHost, HintManager } from "./manager";

let active: HintManager | null = null;

/** Make `manager` the one events go to (null: none) */
export function setActiveHints(manager: HintManager | null) {
  active = manager;
}

/** The active hint manager, if the plugin is loaded */
export function activeHints(): HintManager | null {
  return active;
}

/**
 * Report what happened to the active hint manager: the same as `plugin.hints.events.trigger(name, data)`, for code
 * that has no reference to the plugin. Does nothing while no plugin is loaded (e.g. in component tests).
 */
export const hintEvents = {
  trigger<K extends HintEventName>(name: K, data: HintEventMap[K]): void {
    active?.events.trigger(name, data);
  },
};

/** Register a place that shows cards of `placement` with the active manager; returns the function that unregisters it */
export function registerHintHost(placement: HintPlacement, host: HintHost): () => void {
  return active?.registerHost(placement, host) ?? (() => {});
}
