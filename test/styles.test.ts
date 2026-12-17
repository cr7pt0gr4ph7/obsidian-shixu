import { describe, expect, it } from "vitest";
import { compile } from "sass";

describe("styles", () => {
  it("compiles src/styles to plain CSS", () => {
    const { css } = compile("src/styles/main.scss");
    expect(css).toContain(".sx-root");
    // No Sass syntax may leak into the generated stylesheet
    expect(css).not.toMatch(/@include|@mixin|@use|\$[a-z]/);
  });
});
