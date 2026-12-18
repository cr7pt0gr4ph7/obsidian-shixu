// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { today } from "../../src/parser/dates";
import StatsBoard from "../../src/view/boards/StatsBoard.svelte";
import { makeContext } from "./context";

describe("StatsBoard", () => {
  it("shows the KPI cards, the list rows and today's completed task", () => {
    const { ctx } = makeContext({ Inbox: `- [x] Shipped ✅ ${today()}\n- [ ] Open\n`, Work: "- [ ] Later\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(container.querySelectorAll(".sx-kpi-card")).toHaveLength(4);
    expect(container.querySelector(".sx-kpi-card.is-green .sx-kpi-val")?.textContent).toBe("1");
    expect([...container.querySelectorAll(".sx-list-stat-name")].map((e) => e.textContent)).toEqual(["Inbox", "Work"]);
    expect(container.querySelector(".sx-done-log-title")?.textContent).toBe("Shipped");
    expect(container.querySelector(".sx-bar-col.is-today .sx-bar-val")?.textContent).toBe("1");
  });

  it("switches the trend between 14 and 30 days", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] Open\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(container.querySelectorAll(".sx-bar-col")).toHaveLength(14);
    await fireEvent.click(container.querySelectorAll(".sx-stats-range-seg .sx-seg-btn")[1]);
    expect(ctx.statsTrendDays).toBe(30);
    expect(container.querySelectorAll(".sx-bar-col")).toHaveLength(30);
    expect(container.querySelector(".sx-bar-chart")?.classList.contains("is-dense")).toBe(true);
  });

  it("follows store updates and shows the empty log", () => {
    const { ctx, store } = makeContext({ Inbox: "- [ ] Open\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(container.querySelector(".sx-empty")).toBeTruthy();
    const t = store.lists[0].tasks[0];
    t.status = "x";
    t.completedAt = today();
    ctx.refresh();
    flushSync();
    expect(container.querySelector(".sx-done-log-title")?.textContent).toBe("Open");
    expect(container.querySelector(".sx-kpi-card.is-blue .sx-kpi-val")?.textContent).toBe("0");
  });
});
