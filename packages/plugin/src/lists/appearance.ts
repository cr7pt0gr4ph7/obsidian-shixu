// Colors and icons of lists and contexts
import { tr, translatedTable } from "#obsidian-plugin/i18n";

/** Refined 12-color list theme palette (Shiguangxu-style) */
export const PALETTE = ["blue", "green", "purple", "orange", "teal", "rose", "indigo", "amber", "pink", "sky", "emerald", "slate"];

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Whether a list color is a custom hex color (`#rgb` / `#rrggbb`) rather than a theme color name */
export function isHexColor(color: string): boolean {
  return HEX_COLOR_RE.test(color);
}

/** A hex color (`#rgb` / `#rrggbb`, the `#` optional, any case) as lowercase `#rrggbb`, e.g. a picked one or one to compare; null if it is not one */
// @tg: implements:: [[openspec:task-lists#Custom color in the list appearance dialog]]
export function normalizeHexColor(value: string): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!m) return null;
  const hex = m[1].toLowerCase();
  return "#" + (hex.length === 3 ? [...hex].map((d) => d + d).join("") : hex);
}

/** A list color as read from a file: a theme color name (lowercased) or a hex color (as written); null for anything else */
// @tg: implements:: [[openspec:task-lists#List appearance in the frontmatter]]
export function listColorValue(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (PALETTE.includes(v.toLowerCase())) return v.toLowerCase();
  return isHexColor(v) ? v : null;
}

/** Class that shows a list color: `c-<name>` for a theme color; none for a hex color, which `listColorVar` sets inline */
// @tg: implements:: [[openspec:task-lists#List color and icon]]
export function listColorClass(color: string): string {
  return isHexColor(color) ? "" : `c-${color}`;
}

/** Inline value of `--qx-c` for a hex list color (use with `style:--qx-c`); undefined for a theme color, which `listColorClass` sets */
export function listColorVar(color: string): string | undefined {
  return isHexColor(color) ? color : undefined;
}

/** 16 curated list icons (Shiguangxu-style category icons) */
export const LIST_ICONS = translatedTable<{ id: string; label: string }>(() => [
  { id: "folder", label: tr("icon.folder") },
  { id: "briefcase", label: tr("icon.briefcase") },
  { id: "rocket", label: tr("icon.rocket") },
  { id: "target", label: tr("icon.target") },
  { id: "book-open", label: tr("icon.bookOpen") },
  { id: "home", label: tr("icon.home") },
  { id: "trending-up", label: tr("icon.trendingUp") },
  { id: "flame", label: tr("icon.flame") },
  { id: "heart", label: tr("icon.heart") },
  { id: "star", label: tr("icon.star") },
  { id: "compass", label: tr("icon.compass") },
  { id: "zap", label: tr("icon.zap") },
  { id: "coffee", label: tr("icon.coffee") },
  { id: "globe", label: tr("icon.globe") },
  { id: "award", label: tr("icon.award") },
  { id: "layers", label: tr("icon.layers") },
]);
