// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import FilterBar from "#obsidian-plugin/view/header/FilterBar.svelte";
import { makeContext } from "./context";

const pills = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>(".qx-filter-pill")];

describe("FilterBar", () => {
  it("shows the quick filters and the most used tags on the list boards", () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a #work\n- [ ] b #work #home\n" });
    ctx.section = "all";
    const { container } = render(FilterBar, { props: { ctx } });
    expect(pills(container).filter((p) => !p.classList.contains("qx-filter-tag"))).toHaveLength(11);
    expect(pills(container).filter((p) => p.classList.contains("qx-filter-tag")).map((p) => p.textContent?.trim())).toEqual(["#work", "#home"]);
    expect(pills(container)[0].classList.contains("is-active")).toBe(true);
  });

  it("hides the favorites filter outside the All board", () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "single-list";
    const { container } = render(FilterBar, { props: { ctx } });
    expect(pills(container)).toHaveLength(10);
  });

  it("switches quick filters and toggles a tag filter", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a #work\n" });
    ctx.section = "all";
    const { container } = render(FilterBar, { props: { ctx } });
    await fireEvent.click(pills(container)[1]);
    expect(ctx.quickFilter).toBe("today");
    expect(pills(container)[1].classList.contains("is-active")).toBe(true);
    const tag = container.querySelector<HTMLElement>(".qx-filter-tag")!;
    await fireEvent.click(tag);
    expect(ctx.activeTag).toBe("work");
    expect(pills(container)[1].classList.contains("is-active")).toBe(true);
    await fireEvent.click(tag);
    expect(ctx.activeTag).toBeNull();
  });

  it("shows removable pills for the tag and search on other boards", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] a\n" });
    ctx.section = "day";
    const { container } = render(FilterBar, { props: { ctx } });
    expect(pills(container)).toHaveLength(0);
    ctx.activeTag = "work";
    ctx.query = "report";
    flushSync();
    expect(pills(container)).toHaveLength(2);
    await fireEvent.click(pills(container)[0]);
    expect(ctx.activeTag).toBeNull();
    await fireEvent.click(pills(container)[0]);
    expect(ctx.query).toBe("");
    expect(container.querySelector(".qx-filterbar")).toBeNull();
  });

  it("is empty on the memo board", () => {
    const { ctx } = makeContext({});
    ctx.section = "memos";
    ctx.query = "x";
    const { container } = render(FilterBar, { props: { ctx } });
    expect(container.querySelector(".qx-filterbar")).toBeNull();
  });
});
