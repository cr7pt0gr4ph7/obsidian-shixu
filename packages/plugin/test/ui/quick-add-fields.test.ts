// @vitest-environment jsdom
// UI tests for the estimate, people, blockers and links of quick add: openspec/specs/quick-add-parsing/spec.md
import { describe, expect, it } from "vitest";
import type { Harness, SetupOptions } from "./harness";
import { setup, text } from "./harness";

const m = (h: Harness) => h.modal.contentEl as HTMLElement;
const titleInput = (h: Harness) => m(h).querySelector(".qx-add-title-inp") as HTMLInputElement;
const chips = (root: ParentNode) => [...root.querySelectorAll(".qx-smart-chip")].map(text);

const boot = (files: Record<string, string>, settings: SetupOptions["settings"] = {}) =>
  setup({ files, settings: { defaultSection: "all", quickAddLanguages: ["zh", "en"], ...settings } });

async function openDialog(h: Harness) {
  await h.click(h.$(".qx-header-add")!);
  await h.advance(30);
}
async function add(h: Harness, title: string) {
  await openDialog(h);
  await h.type(titleInput(h), title);
  await h.click(h.button("Create task", m(h)));
}

describe("estimate, people, blockers and links in quick add", () => {
  // @tg: verifies:: [[openspec:quick-add-parsing#Estimate, people, blockers and links#Preview chips of the fields]]
  it("previews and saves them from the dialog", async () => {
    const h = await boot({ Home: "" });
    await openDialog(h);
    await h.type(titleInput(h), "Report est 90m waiting for Alice, [[People/Bob|Bob]] link: [[Notes/Plan]]");
    expect(chips(m(h))).toEqual(["Estimate 1h30m", "Waiting for Alice, Bob", "🔗 Notes/Plan"]);
    await h.click(h.button("Create task", m(h)));
    expect(h.lines("Home")).toEqual(["- [ ] Report [waiting::Alice, [[People/Bob|Bob]]] [since::2026-12-05] [estimate::1h30m] [link::[[Notes/Plan]]]"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Live preview#Preview chips]]
  it("previews the date, the time and the tag", async () => {
    const h = await boot({ Home: "" });
    await openDialog(h);
    await h.type(titleInput(h), "Report tomorrow 3pm #work");
    expect(chips(m(h))).toEqual(["📅 Tomorrow", "⏰ 15:00", "#work"]);
  });

  it("previews them in Chinese", async () => {
    const h = await boot({ Home: "" }, { language: "zh" });
    await openDialog(h);
    await h.type(titleInput(h), "写报告 预计2小时 等待 张三");
    expect(chips(m(h))).toEqual(["预计 2h", "等待 张三"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Estimate, people, blockers and links#Add row and subtasks]]
  it("recognizes them in a card's add row and in subtasks", async () => {
    const h = await boot({ Home: "- [ ] Parent" });
    await h.click(h.$("button.qx-addrow")!);
    const input = h.$(".qx-addrow-input") as HTMLInputElement;
    await h.type(input, "Call waiting for Bob");
    expect(chips(h.root)).toEqual(["Waiting for Bob"]);
    await h.press("Enter", {}, input);
    expect(h.lines("Home")[1]).toBe("- [ ] Call [waiting::Bob] [since::2026-12-05]");
    const id = await h.store.addTask("Home", "Report est 2h", undefined, { subtasks: [{ title: "Draft est 30m waiting for Alice" }] });
    expect(h.store.find(id!)!.task.children[0]).toMatchObject({ title: "Draft", estimate: 30, waiting: ["Alice"], since: "2026-12-05" });
    await h.store.addTask("Home", "Child 预计1小时", h.store.list("Home")!.tasks[0].id);
    expect(h.store.list("Home")!.tasks[0].children[0]).toMatchObject({ title: "Child", estimate: 60 });
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Blockers by title#Blocker by its title]]
  it("links a blocker by title, as one undo step across two lists", async () => {
    const before = { Home: "- [ ] Send offer", Work: "- [ ] Plan slides\n- [ ] Plan trip" };
    const h = await boot(before);
    await openDialog(h);
    await h.type(titleInput(h), "Hold talk blocked by [[plan slides]]");
    expect(chips(m(h))).toEqual(["⛔ Plan slides"]);
    await h.click(h.button("Create task", m(h)));
    const blockId = /^- \[ \] Plan slides \^(\w+)$/.exec(h.lines("Work")[0])?.[1];
    expect(blockId).toBeTruthy();
    expect(h.lines("Home")[1]).toBe(`- [ ] Hold talk [blockedBy::[[Work#^${blockId}]]]`);
    const t = h.store.list("Home")!.tasks[1];
    expect(h.store.deps.blockers(t)).toMatchObject([{ label: "Plan slides", open: true }]);
    await h.store.undo();
    expect(h.lines("Home")).toEqual([before.Home]);
    expect(h.lines("Work")).toEqual(before.Work.split("\n"));
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Blockers by title#Part of a title]]
  it("takes part of a title only when one task has it, and never the parent", async () => {
    const h = await boot({ Home: "- [ ] Plan slides\n- [ ] Plan trip\n- [x] Book flight" });
    await openDialog(h);
    await h.type(titleInput(h), "Talk blocked by [[slides]], [[Plan]], [[Book flight]]");
    expect(chips(m(h))).toEqual(["⛔ Plan slides", "⛔ Plan (Not found)", "⛔ Book flight (Not found)"]);
    const parent = h.store.list("Home")!.tasks[0].id;
    const id = await h.store.addTask("Home", "Draft blocked by [[Plan slides]]", parent);
    expect(h.store.find(id!)!.task.blockedBy).toEqual(["Plan slides"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Blockers by title#Own list first]]
  it("prefers the own list and keeps an existing block id", async () => {
    const h = await boot({ Work: "- [ ] Plan ^other", Home: "- [ ] Plan ^mine" });
    await h.store.addTask("Home", "Talk blocked by [[Plan]]");
    expect(h.store.list("Home")!.tasks[1].blockedBy).toEqual(["Home#^mine"]);
  });

  // @tg: verifies:: [[openspec:quick-add-parsing#Estimate, people, blockers and links#Keyword help of the fields]]
  it("lists examples in each language's keyword help", async () => {
    const h = await boot({ Home: "" });
    const tab = h.app.__settingTabs[0];
    document.body.appendChild(tab.containerEl);
    tab.display();
    const desc = (name: string) =>
      text([...tab.containerEl.querySelectorAll<HTMLElement>(".setting-item")].find((x) => text(x.querySelector(".setting-item-name")) === name)!.querySelector(".setting-item-description"));
    for (const x of ["est 2h", "waiting for Alice", "blocked by [[Task]]", "link: [[Note]]"]) expect(desc("English")).toContain(x);
    for (const x of ["预计2小时", "等待 张三", "受阻于[[事项]]", "链接：[[笔记]]"]) expect(desc("Chinese (中文)")).toContain(x);
    for (const x of ["dauert 2 std", "warten auf [[Anna]]"]) expect(desc("German (Deutsch)")).toContain(x);
  });

  it("keeps the title and an own field name of the API's literal titles", async () => {
    const h = await boot({ Home: "" });
    const id = await h.store.addTask("Home", "Report est 2h waiting for Alice", undefined, {}, true);
    expect(h.store.find(id!)!.task).toMatchObject({ title: "Report est 2h waiting for Alice", estimate: 0 });
  });
});
