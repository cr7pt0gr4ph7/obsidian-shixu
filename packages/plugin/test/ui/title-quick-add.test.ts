// @vitest-environment jsdom
// UI tests for quick add in the title field of a task row: openspec/specs/task-rows/spec.md and task-operations/spec.md
import { describe, expect, it } from "vitest";
import type { Harness } from "./harness";
import { setup, text } from "./harness";

const boot = (files: Record<string, string>) => setup({ files, settings: { defaultSection: "all", quickAddLanguages: ["zh", "en"] } });
const chips = (h: Harness) => [...h.root.querySelectorAll(".qx-smart-chip")].map(text);

async function edit(h: Harness, from: string, to: string): Promise<HTMLInputElement> {
  await h.dblclick(h.$(".qx-title-text", h.row(from))!);
  const input = h.$(".qx-inline-edit") as HTMLInputElement;
  await h.type(input, to);
  return input;
}
const rename = async (h: Harness, from: string, to: string) => h.press("Enter", {}, await edit(h, from, to));

describe("quick add in a row's title field", () => {
  // @tg: verifies:: [[openspec:task-rows#Quick add in a row's title field#Tag typed in a title]]
  it("adds a typed tag to the task's tags", async () => {
    const h = await boot({ Home: "- [ ] Call Anna #work" });
    await rename(h, "Call Anna", "Call #phone Anna");
    expect(h.lines("Home")).toEqual(["- [ ] Call Anna #work #phone"]);
    await rename(h, "Call Anna", "Call Anna #Work");
    expect(h.lines("Home")).toEqual(["- [ ] Call Anna #work #phone"]);
  });

  // @tg: verifies:: [[openspec:task-rows#Quick add in a row's title field#Date and time added at the end]]
  it("dates the task, also when the field is left", async () => {
    const h = await boot({ Home: "- [ ] Call Anna" });
    await h.blur(await edit(h, "Call Anna", "Call Anna tomorrow 3pm"));
    expect(h.store.lists[0].tasks[0]).toMatchObject({ title: "Call Anna", due: "2026-12-06", time: "15:00" });
  });

  // @tg: verifies:: [[openspec:task-rows#Quick add in a row's title field#Preview below the field]]
  it("previews what is read, and Escape changes nothing", async () => {
    const h = await boot({ Home: "- [ ] Call Anna today again" });
    const input = await edit(h, "Call Anna today again", "Call Anna today again");
    expect(chips(h)).toEqual([]);
    await h.type(input, "Call Anna today again tomorrow #phone");
    expect(chips(h)).toEqual(["📅 Tomorrow", "#phone"]);
    await h.press("Escape", {}, input);
    expect(h.$(".qx-task .qx-smart-preview")).toBeNull();
    expect(h.lines("Home")).toEqual(["- [ ] Call Anna today again"]);
  });

  // @tg: verifies:: [[openspec:task-rows#Quick add in a row's title field#Title of a new task]]
  it("reads the title of \"Move to new task\"", async () => {
    const h = await boot({ Home: "- [ ] Plan trip #a\n  - [ ] Book hotel" });
    const sub = h.store.lists[0].tasks[0].children[0].id;
    await h.ctx.moveToNewTask(sub);
    const input = h.$(".qx-newtask-input") as HTMLInputElement;
    await h.type(input, "Hotel tomorrow #travel");
    expect(chips(h)).toEqual(["📅 Tomorrow", "#travel"]);
    await h.press("Enter", {}, input);
    expect(h.store.lists[0].tasks[1]).toMatchObject({ title: "Hotel", due: "2026-12-06", tags: ["a", "travel"] });
  });
});

describe("what an edited title does to the task", () => {
  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title#Values replaced and added]]
  it("replaces the date, keeps the time and adds the tag", async () => {
    const h = await boot({ Home: "- [ ] Report #work 📅 2026-12-05 ⏰ 09:00" });
    await rename(h, "Report", "Report tomorrow important #home");
    expect(h.store.lists[0].tasks[0]).toMatchObject({ title: "Report", due: "2026-12-06", time: "09:00", important: true, urgent: false, tags: ["work", "home"], postponed: 1 });
  });

  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title#One undo step]]
  it("is one undo step across two lists", async () => {
    const files = { Home: "- [ ] Report", Work: "- [ ] Plan slides" };
    const h = await boot(files);
    const input = await edit(h, "Report", "Report draft #home blocked by [[slides]]");
    expect(chips(h)).toEqual(["#home", "⛔ Plan slides"]);
    await h.press("Enter", {}, input);
    const blockId = /^- \[ \] Plan slides \^(\w+)$/.exec(h.lines("Work")[0])?.[1];
    expect(blockId).toBeTruthy();
    expect(h.lines("Home")).toEqual([`- [ ] Report draft #home [blockedBy::[[Work#^${blockId}]]]`]);
    await h.store.undo();
    expect(h.lines("Home")).toEqual([files.Home]);
    expect(h.lines("Work")).toEqual([files.Work]);
  });

  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title#Shelved task gets a date]]
  it("takes a shelved task off the shelf", async () => {
    const h = await boot({ Home: "- [ ] Report" });
    const t = h.store.lists[0].tasks[0];
    await h.store.update(t.id, { shelved: true });
    await h.store.editTitle(t.id, "Report tomorrow");
    expect(h.store.find(t.id)!.task).toMatchObject({ title: "Report", due: "2026-12-06", shelved: false });
  });

  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title#No circular blocker]]
  it("finds neither the task itself nor one that waits for it", async () => {
    const h = await boot({ Home: "- [ ] Report ^r\n- [ ] Plan slides [blockedBy::[[Home#^r]]]" });
    await edit(h, "Report", "Report blocked by [[Plan slides]], [[Report]]");
    expect(chips(h)).toEqual(["⛔ Plan slides (Not found)", "⛔ Report (Not found)"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title]]
  it("adds people with the waiting status, links and an estimate", async () => {
    const h = await boot({ Home: "- [ ] Offer [waiting::Bob] [since::2026-12-01] [estimate::1h]" });
    const { id } = h.store.lists[0].tasks[0];
    await h.store.editTitle(id, "Offer est 2h link: [[Note]] waiting for Alice");
    const t = h.store.find(id)!.task;
    expect(t).toMatchObject({ title: "Offer", estimate: 120, waiting: ["Bob", "Alice"], since: "2026-12-01", status: "&" });
    expect(t.links.map((l) => l.target)).toEqual(["[[Note]]"]);
  });

  // @tg: verifies:: [[openspec:task-operations#Quick add in an edited title]]
  it("writes and records nothing when nothing changes", async () => {
    const h = await boot({ Home: "- [ ] Report #work" });
    expect(await h.store.editTitle(h.store.lists[0].tasks[0].id, "Report #work")).toBe(false);
  });
});
