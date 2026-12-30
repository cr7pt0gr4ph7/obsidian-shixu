import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { compile } from "sass";

const STYLES = `${import.meta.dirname}/../src/styles`;

describe("styles", () => {
  // The layout itself needs a browser; this checks the rules it rests on
  // @tg: verifies:: [[openspec:mobile#"New task" dialog on phones#Buttons stay while the fields scroll]]
  // @tg: verifies:: [[openspec:mobile#"New task" dialog on phones#Buttons above the keyboard]]
  it("keeps the buttons of New task at the bottom on phones and ends the dialog above the keyboard", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    const phone = css.split("@media").filter((block) => /^[^{]*max-width: 760px/.test(block)).join("");
    expect(phone).toMatch(/\.qx-modal-btns\.qx-add-btns \{[^}]*position: sticky;[^}]*background: #ffffff;/);
    expect(phone).toMatch(/\.modal-container \.modal:has\(\.qx-addmodal\) \{[^}]*max-height: calc\([^}]*var\(--keyboard-height, 0px\)\) !important/);
    expect(phone).toMatch(/\.modal-content \{[^}]*scroll-padding-bottom/);
  });

  it("compiles src/styles to plain CSS", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    expect(css).toContain(".qx-root");
    // No Sass syntax may leak into the generated stylesheet
    expect(css).not.toMatch(/@include|@mixin|@use|\$[a-z]/);
  });

  it("keeps the unused partials compilable but out of the stylesheet", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    for (const file of readdirSync(`${STYLES}/unused`)) {
      expect(() => compile(`${STYLES}/unused/${file}`, { loadPaths: [STYLES] })).not.toThrow();
    }
    expect(css).not.toMatch(/qx-day-lunar|qx-month-cell|qx-agenda-sec|qx-mobile-tabs|qx-addbar/);
  });

  // @tg: verifies:: [[openspec:main-view#Width of the boards#Switching between boards in a wide view]]
  it("gives every board with one column the same width", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    for (const board of ["stream-wrap", "timeline-wrap", "goals", "history"]) {
      expect(css.match(new RegExp(`\\n\\.qx-${board} \\{([^}]*)\\}`))?.[1]).toMatch(/max-width: 820px;[^}]*margin: 0 auto;/);
    }
    expect(css.match(/\n\.qx-stats \{([^}]*)\}/)?.[1]).toContain("max-width: 1040px;");
  });

  // @tg: verifies:: [[openspec:planning-boards#Current time in the schedule#Line across a task]]
  it("draws the current-time line in front of the tasks and half transparent, in Schedule and the timeline", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    const body = (selector: string) => css.match(new RegExp(`\\n\\${selector} \\{([^}]*)\\}`))?.[1] ?? "";
    const z = (selector: string) => Number(body(selector).match(/z-index: (\d+)/)?.[1]);
    for (const line of [".qx-tl-nowline", ".qx-tlb-nowline"]) {
      expect(body(line)).toContain("opacity: 0.5;");
      expect(z(line)).toBeGreaterThan(Math.max(z(".qx-tl-event"), z(".qx-tlb-item")));
    }
  });

  // The layout itself needs a browser; this checks that no width limit comes back
  // @tg: verifies:: [[openspec:task-detail#List selector#List pill fills the header]]
  it("lets the drawer's list pill and its input grow to the header's free width", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
    for (const part of [".qx-detail-listpill.qx-detail-list-picker", ".qx-detail-list-name", "input.qx-detail-list-input"]) {
      const own = rules.filter((r) => r.selector.endsWith(part));
      expect(own.some((r) => /flex: 1 1 0;/.test(r.body) && /min-width: 0;/.test(r.body))).toBe(true);
      expect(own.map((r) => r.body).join()).not.toMatch(/max-width|field-sizing/);
    }
  });

  // Obsidian shows no tooltip for an `aria-label` whose element has the computed style `--no-tooltip: true`. The property
  // is inherited, so the controls inside have to turn it off again
  // @tg: verifies:: [[openspec:main-view#Matches in other views#No tooltip over the other matches]]
  it("turns off the tooltip of the other matches' label, but not the tooltips inside", () => {
    const { css } = compile(`${STYLES}/main.scss`);
    expect(css).toMatch(/\.qx-other-matches \{[^}]*--no-tooltip: true;/);
    expect(css).toMatch(/\.qx-other-matches > \* \{\s*--no-tooltip: false;/);
  });
});
