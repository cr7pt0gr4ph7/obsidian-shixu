// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import Body from "../../src/view/Body.svelte";
import { OTHER_MATCHES_ALL_UP_TO, OTHER_MATCHES_LIMIT } from "../../src/view/searchMatches.svelte";
import { tr } from "../../src/i18n";
import { today } from "../../src/parser/dates";
import { makeContext } from "./context";

const titles = (c: HTMLElement) => [...c.querySelectorAll(".sx-other-match-title")].map((e) => e.textContent);

describe("Matches in other views", () => {
  // @tg: verifies:: [[openspec:main-view#Matches in other views#Board without matches]]
  it("lists matches of all tasks below a board that shows none, open tasks first", () => {
    const { ctx } = makeContext({ Work: "- [x] Pay invoice\n- [ ] Send invoice #billing\n- [ ] Call bank" });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(container.querySelector(".sx-other-matches-head")?.textContent).toContain(tr("view.otherMatches"));
    expect(titles(container)).toEqual(["Send invoice", "Pay invoice"]);
    expect(container.querySelector(".sx-other-match.is-done")?.textContent).toContain("Pay invoice");
    // After the day cards, in the board's stream of cards
    expect(container.querySelectorAll(".sx-other-matches")).toHaveLength(1);
    expect(container.querySelector(".sx-stream-wrap > .sx-other-matches:last-child")).not.toBeNull();
  });

  it("is placed below boards without a stream of cards", () => {
    const { ctx } = makeContext({ Work: "- [ ] Send invoice" });
    ctx.setSection("repeat");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(container.querySelectorAll(".sx-other-matches")).toHaveLength(1);
    expect(container.querySelector(".sx-body.has-other-matches > .sx-other-matches")).not.toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Board with some matches]]
  it("lists only the matches the board doesn't show", () => {
    const { ctx } = makeContext({ Work: `- [ ] Send invoice 📅 ${today()}\n- [ ] Check invoice\n- [ ] Call bank` });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(container.querySelector(".sx-day-card.is-today")?.textContent).toContain("Send invoice");
    expect(titles(container)).toEqual(["Check invoice"]);
    expect(container.querySelector(".sx-other-matches-count")?.textContent).toBe("1");
  });

  it("doesn't list the shelved tasks the shelf card of My day shows", () => {
    const { ctx } = makeContext({ Work: "- [ ] Send invoice [shelved::yes]\n- [ ] Check invoice" });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(titles(container)).toEqual(["Check invoice"]);
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Board with every match]]
  it("isn't shown while the board shows every match, or without a search", () => {
    const { ctx } = makeContext({ Work: "- [ ] Send invoice\n- [ ] Call bank" });
    ctx.setSection("list");
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(container.querySelector(".sx-other-matches")).toBeNull();
    ctx.query = "invoice";
    flushSync();
    expect(container.querySelector(".sx-other-matches")).toBeNull();
    ctx.query = "nothing";
    flushSync();
    expect(container.querySelector(".sx-other-matches")).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Many other matches]]
  it.each([
    [OTHER_MATCHES_ALL_UP_TO, OTHER_MATCHES_ALL_UP_TO],
    [OTHER_MATCHES_ALL_UP_TO + 1, OTHER_MATCHES_LIMIT],
  ])("lists all of up to 10 matches, otherwise the first 5 (%i matches → %i rows)", (n, listed) => {
    const lines = Array.from({ length: n }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(titles(container)).toHaveLength(listed);
    expect(!!container.querySelector(".sx-other-matches-more")).toBe(listed < n);
  });

  it("ignores the tag filter and lists only the first matches", () => {
    const lines = Array.from({ length: OTHER_MATCHES_ALL_UP_TO + 5 }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("list");
    ctx.activeTag = "billing";
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(titles(container)).toHaveLength(OTHER_MATCHES_LIMIT);
    expect(container.querySelector(".sx-other-matches-count")?.textContent).toBe(String(OTHER_MATCHES_ALL_UP_TO + 5));
    expect(container.querySelector(".sx-other-matches-more")?.textContent).toBe(
      tr("view.moreMatches", { n: OTHER_MATCHES_ALL_UP_TO + 5 - OTHER_MATCHES_LIMIT })
    );
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Show all matches]]
  it("runs the search in All when the number of further matches is clicked", async () => {
    const lines = Array.from({ length: OTHER_MATCHES_ALL_UP_TO + 5 }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("day");
    ctx.activeTag = "billing";
    ctx.quickFilter = "important";
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    await fireEvent.click(container.querySelector(".sx-other-matches-more")!);
    flushSync();
    expect(ctx.section).toBe("list");
    expect(ctx.query).toBe("invoice");
    expect(ctx.activeTag).toBeNull();
    expect(ctx.quickFilter).toBe("all");
    expect(container.querySelector(".sx-other-matches")).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Open a match]]
  it("opens a match in the detail drawer when clicked", async () => {
    const { ctx } = makeContext({ Work: "- [ ] Send invoice" });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    await fireEvent.click(container.querySelector(".sx-other-match")!);
    flushSync();
    expect(ctx.selectedId).toBe(ctx.store.lists[0].tasks[0].id);
    expect(container.querySelector(".sx-detail")).not.toBeNull();
  });
});
