// Bundled Lucide icons: registered when Obsidian lacks them, removed on unload, and complete for the names src/ uses
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { iconRegistry } from "obsidian";
import { BUNDLED_ICONS, iconSvg, registerMissingIcons, unregisterIcons } from "#obsidian-plugin/icons";
import { LIST_ICONS } from "@quiet-tasks/task-store/lists/appearance";
import { SECTIONS } from "#obsidian-plugin/view/sections";
import { DEFAULT_TASK_STATUSES } from "#obsidian-plugin/statuses";
import { AREA_ICONS } from "#obsidian-plugin/view/task/statusMenu";

const SRC = join(import.meta.dirname, "../src");

afterEach(() => iconRegistry.clear());

describe("registering bundled icons", () => {
  // @tg: [[decisions#Bundled Lucide icons]]
  it("adds only the icons Obsidian doesn't have and removes only those", () => {
    iconRegistry.set("check", "<built-in/>");
    iconRegistry.set("x", "<built-in/>");
    const added = registerMissingIcons();
    expect(added).not.toContain("check");
    expect(added).not.toContain("x");
    expect(added).toHaveLength(Object.keys(BUNDLED_ICONS).length - 2);
    expect(iconRegistry.get("check-circle-2")).toBe(iconSvg(BUNDLED_ICONS["check-circle-2"]));

    unregisterIcons(added);
    expect([...iconRegistry.keys()].sort()).toEqual(["check", "x"]);
    expect(iconRegistry.get("check")).toBe("<built-in/>");
  });

  it("adds nothing when every icon is already registered", () => {
    for (const id of Object.keys(BUNDLED_ICONS)) iconRegistry.set(id, "<built-in/>");
    expect(registerMissingIcons()).toEqual([]);
  });
});

describe("iconSvg", () => {
  it("nests the 24×24 drawing in an svg that fills Obsidian's 100×100 box and inherits the stroke width", () => {
    const svg = iconSvg([
      ["path", { d: "M20 6 9 17l-5-5" }],
      ["circle", { cx: 12, cy: 12, r: 10 }],
    ]);
    expect(svg).toMatch(/^<svg [^>]*width="100" height="100" viewBox="0 0 24 24"[^>]*>/);
    expect(svg).toContain('stroke="currentColor"');
    expect(svg).not.toContain("stroke-width");
    expect(svg).toContain('<path d="M20 6 9 17l-5-5"/><circle cx="12" cy="12" r="10"/></svg>');
  });

  it("escapes attribute values", () => {
    expect(iconSvg([["path", { d: 'a"<&' }]])).toContain('d="a&quot;&lt;&amp;"');
  });
});

/** String literals in the icon arguments and icon fields of every source file of the plugin and its controls */
function iconNamesInSources(dirs = [SRC, join(SRC, "../../shared/ui-controls/src")]): Map<string, string> {
  const found = new Map<string, string>();
  const patterns = [
    // setIcon(el, "x"), .setIcon("x"), {@attach icon(a ? "x" : "y")}, addRibbonIcon("x", …)
    /\b(?:setIcon|icon|addRibbonIcon)\(((?:[^()]|\([^()]*\))*)\)/g,
    // { icon: "x" }, icon="x", props default `icon = "x"`
    /\bicon\s*[:=]\s*("[^"]*")/g,
    // icon={a ? "x" : "y"} of the button components
    /\bicon=\{([^{}]*)\}/g,
    // the iconBtn snippet of the header: {@render iconBtn(cls, "x", …)}
    /\biconBtn\(\s*(?:"[^"]*"|[^,]+),\s*([^,]+),/g,
    // getIcon() { return "x"; } of the view
    /\bgetIcon\(\)\s*\{\s*return ("[^"]*")/g,
  ];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|svelte)$/.test(f) && p !== join(SRC, "icons.ts")) {
        const text = readFileSync(p, "utf8");
        for (const re of patterns)
          for (const m of text.matchAll(re))
            // (class names in `createSpan({ cls: "…" })` arguments are not icons)
            for (const lit of m[1].matchAll(/(?<!cls:\s*)"([a-z][a-z0-9-]*)"/g)) if (!found.has(lit[1])) found.set(lit[1], p);
      }
    }
  };
  dirs.forEach(walk);
  return found;
}

/** Alternative drawings that are bundled on purpose although src/ doesn't use them yet */
const ALTERNATIVE_ICONS = ["folder-off-alt"];

describe("bundled icon set", () => {
  it("contains every icon name used in src/", () => {
    const names = iconNamesInSources();
    // The scan must find the icons of all kinds of call sites
    for (const n of ["calendar-check", "chevron-left", "archive-restore", "send-horizontal", "columns", "group", "pin"])
      expect(names.has(n), n).toBe(true);
    const missing = [...names].filter(([n]) => !(n in BUNDLED_ICONS)).map(([n, file]) => `${n} (${file})`);
    expect(missing).toEqual([]);
  });

  it("contains the list icons, the section icons and the default list icons", () => {
    const ids = [...LIST_ICONS.map((ic) => ic.id), ...SECTIONS.map((s) => s.icon), "rocket", "briefcase", "book-open", "home", "trending-up", "flame", "heart", "folder", ...Object.values(AREA_ICONS), ...DEFAULT_TASK_STATUSES.flatMap((s) => (s.symbol ? [s.symbol] : []))];
    expect(ids.filter((id) => !(id in BUNDLED_ICONS))).toEqual([]);
  });

  it("bundles no icon that src/ doesn't use, except the alternative drawings", () => {
    const names = iconNamesInSources();
    const used = new Set([...names.keys(), ...LIST_ICONS.map((ic) => ic.id), ...DEFAULT_TASK_STATUSES.map((s) => s.symbol), ...Object.values(AREA_ICONS), ...ALTERNATIVE_ICONS]);
    expect(Object.keys(BUNDLED_ICONS).filter((id) => !used.has(id))).toEqual([]);
  });
});
