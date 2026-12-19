// @vitest-environment jsdom
import { render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { beforeEach, describe, expect, it } from "vitest";
import { setLang } from "../../src/i18n";
import SavingIndicator from "../../src/view/SavingIndicator.svelte";
import { makeContext } from "./context";

describe("SavingIndicator", () => {
  beforeEach(() => setLang("en"));

  // @tg: verifies:: [[openspec:main-view#Progress indicator for slow saves#Announced to screen readers]]
  it("shows the saving status in a live region while ctx.writing is set", () => {
    const { ctx } = makeContext({});
    const { container } = render(SavingIndicator, { props: { ctx } });
    const region = container.querySelector('[role="status"]')!;
    expect(region).not.toBeNull();
    expect(region.textContent?.trim()).toBe("");
    ctx.writing = true;
    flushSync();
    expect(region.textContent?.trim()).toBe("Saving changes…");
    expect(region.querySelector(".sx-saving-spinner")?.getAttribute("aria-hidden")).toBe("true");
    ctx.writing = false;
    flushSync();
    expect(region.querySelector(".sx-saving")).toBeNull();
  });
});
