// The extensions of the loaded plugin, reachable without passing the plugin around: the plugin sets them on load and
// clears them on unload, like the usage hints. Without a plugin there are none
import { ExtensionRegistry } from "./registry";
import type { ExtensionReader } from "./types";

const NO_EXTENSIONS: ExtensionReader = new ExtensionRegistry();
let active: ExtensionReader = NO_EXTENSIONS;

/** Make `reader` the one the core reads (null: none) */
export function setActiveExtensions(reader: ExtensionReader | null) {
  active = reader ?? NO_EXTENSIONS;
}

/** The published extensions. Components read `ctx.rev` too, which every change of them bumps */
export function extensions(): ExtensionReader {
  return active;
}
