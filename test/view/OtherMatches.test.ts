// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { Menu } from "obsidian";
import { describe, expect, it, vi } from "vitest";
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
    ctx.setSection("recurring");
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
    ctx.setSection("all");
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
    ctx.setSection("all");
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

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Show more matches]]
  it("lists 5 more matches per click while at least 10 are left, otherwise all of them", async () => {
    const lines = Array.from({ length: 25 }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    const more = () => container.querySelector(".sx-other-matches-more");
    for (const [listed, left] of [
      [5, 20],
      [10, 15],
      [15, 10],
      [20, 5],
    ]) {
      expect(titles(container)).toHaveLength(listed);
      expect(more()?.textContent).toBe(tr("view.moreMatches", { n: left }));
      await fireEvent.click(more()!);
      flushSync();
    }
    expect(titles(container)).toHaveLength(25);
    expect(more()).toBeNull();
    expect(ctx.section).toBe("day");
    // A new search lists the first matches again
    ctx.query = "invoice ";
    flushSync();
    expect(titles(container)).toHaveLength(25);
    ctx.query = "invoic";
    flushSync();
    expect(titles(container)).toHaveLength(OTHER_MATCHES_LIMIT);
  });

  it("lists all remaining matches when fewer than 10 are left", async () => {
    const lines = Array.from({ length: OTHER_MATCHES_ALL_UP_TO + 4 }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    expect(titles(container)).toHaveLength(OTHER_MATCHES_LIMIT);
    await fireEvent.click(container.querySelector(".sx-other-matches-more")!);
    flushSync();
    expect(titles(container)).toHaveLength(OTHER_MATCHES_ALL_UP_TO + 4);
    expect(container.querySelector(".sx-other-matches-more")).toBeNull();
  });

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Show all matches]]
  it("runs the search in All when the header is clicked", async () => {
    const lines = Array.from({ length: OTHER_MATCHES_ALL_UP_TO + 5 }, (_, i) => `- [ ] Invoice ${i + 1}`).join("\n");
    const { ctx } = makeContext({ Work: lines });
    ctx.setSection("day");
    ctx.activeTag = "billing";
    ctx.quickFilter = "important";
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    await fireEvent.click(container.querySelector(".sx-other-matches-head")!);
    flushSync();
    expect(ctx.section).toBe("all");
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

  // @tg: verifies:: [[openspec:main-view#Matches in other views#Menu of a match]]
  it("opens the task menu, without shelving, when a match is right-clicked", async () => {
    const { ctx } = makeContext({ Work: "- [ ] Send invoice", Home: "" });
    ctx.setSection("day");
    ctx.query = "invoice";
    const { container } = render(Body, { props: { ctx } });
    flushSync();
    (Menu as unknown as { last: unknown }).last = null;
    await fireEvent.contextMenu(container.querySelector(".sx-other-match")!);
    const menu = (Menu as unknown as { last: { titles(): string[]; items: { title: string; callback: (() => unknown) | null }[] } }).last;
    expect(menu).not.toBeNull();
    expect(menu.titles()).toEqual([
      tr("view.markComplete"),
      tr("view.markFailed"),
      tr("view.moveToToday"),
      tr("view.moveToTomorrow"),
      tr("view.postponeOneWeek"),
      tr("view.moveToList"),
      tr("goals.goals"),
      `${tr("view.cut")} (Ctrl+X)`,
      `${tr("view.copy")} (Ctrl+C)`,
      `${tr("view.paste")} (Ctrl+V)`,
      tr("view.blockedByMenu"),
      tr("view.waitingForMenu"),
      tr("view.editDetails"),
      tr("common.openFile"),
      tr("common.delete"),
    ]);
    expect(ctx.selectedId).toBeNull();
    menu.items.find((i) => i.title === tr("view.markComplete"))!.callback!();
    await vi.waitFor(() => expect(ctx.store.lists.find((l) => l.name === "Work")!.tasks[0].status).toBe("x"));
  });

  it("opens the task menu on a long-press, without opening the task", async () => {
    vi.useFakeTimers();
    try {
      const { ctx } = makeContext({ Work: "- [ ] Send invoice" });
      ctx.setSection("day");
      ctx.query = "invoice";
      const { container } = render(Body, { props: { ctx } });
      flushSync();
      (Menu as unknown as { last: unknown }).last = null;
      const el = container.querySelector(".sx-other-match")!;
      await fireEvent.touchStart(el, { touches: [{ clientX: 10, clientY: 10 }] });
      vi.advanceTimersByTime(500);
      expect((Menu as unknown as { last: { shownAt: unknown } | null }).last?.shownAt).toEqual({ x: 10, y: 10 });
      const end = new Event("touchend", { bubbles: true, cancelable: true });
      el.dispatchEvent(end);
      expect(end.defaultPrevented).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
