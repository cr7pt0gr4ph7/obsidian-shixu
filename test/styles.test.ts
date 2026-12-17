import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { compile } from "sass";

describe("styles", () => {
  it("compiles src/styles to plain CSS", () => {
    const { css } = compile("src/styles/main.scss");
    expect(css).toContain(".sx-root");
    // No Sass syntax may leak into the generated stylesheet
    expect(css).not.toMatch(/@include|@mixin|@use|\$[a-z]/);
  });

  it("keeps the unused partials compilable but out of the stylesheet", () => {
    const { css } = compile("src/styles/main.scss");
    for (const file of readdirSync("src/styles/unused")) {
      expect(() => compile(`src/styles/unused/${file}`, { loadPaths: ["src/styles"] })).not.toThrow();
    }
    expect(css).not.toMatch(/sx-day-lunar|sx-month-cell|sx-agenda-sec|sx-mobile-tabs|sx-addbar/);
  });
});
