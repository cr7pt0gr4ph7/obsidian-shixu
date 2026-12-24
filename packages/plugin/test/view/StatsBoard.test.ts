// @vitest-environment jsdom
import { fireEvent, render } from "@testing-library/svelte";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { today } from "#obsidian-plugin/parser/dates";
import StatsBoard from "#obsidian-plugin/view/boards/StatsBoard.svelte";
import { makeContext } from "./context";

describe("StatsBoard", () => {
  it("shows the KPI cards, the list rows and today's completed task", () => {
    const { ctx } = makeContext({ Inbox: `- [x] Shipped ✅ ${today()}\n- [ ] Open\n`, Work: "- [ ] Later\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(container.querySelectorAll(".qx-kpi-card")).toHaveLength(4);
    expect(container.querySelector(".qx-kpi-card.is-green .qx-kpi-val")?.textContent).toBe("1");
    expect([...container.querySelectorAll(".qx-list-stat-name")].map((e) => e.textContent)).toEqual(["Inbox", "Work"]);
    expect(container.querySelector(".qx-done-log-title")?.textContent).toBe("Shipped");
    expect(container.querySelector(".qx-bar-col.is-today .qx-bar-val")?.textContent).toBe("1");
  });

  it("switches the kind of period and the tabs of Completed by", async () => {
    const { ctx } = makeContext({ Inbox: "- [ ] Open\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(ctx.statsPeriod).toBeNull();
    await fireEvent.click(container.querySelectorAll(".qx-period-kinds .qx-seg-btn")[0]);
    expect(ctx.statsPeriod?.kind).toBe("week");
    expect(container.querySelectorAll(".qx-bar-col")).toHaveLength(7);
    await fireEvent.click(container.querySelectorAll(".qx-period-kinds .qx-seg-btn")[3]);
    expect(container.querySelector(".qx-yhm-months")).not.toBeNull();
    await fireEvent.click(container.querySelectorAll(".qx-stats-tabs .qx-seg-btn")[2]);
    expect(ctx.statsTab).toBe("weekdays");
    expect(container.querySelector(".qx-completed-by .qx-empty")).not.toBeNull();
  });

  it("follows store updates and shows the empty log", () => {
    const { ctx, store } = makeContext({ Inbox: "- [ ] Open\n" });
    const { container } = render(StatsBoard, { props: { ctx } });
    expect(container.querySelector(".qx-log-card .qx-empty")).toBeTruthy();
    const t = store.lists[0].tasks[0];
    t.status = "x";
    t.completedAt = today();
    ctx.refresh();
    flushSync();
    expect(container.querySelector(".qx-done-log-title")?.textContent).toBe("Open");
    expect(container.querySelector(".qx-kpi-card.is-blue .qx-kpi-val")?.textContent).toBe("0");
  });
});
