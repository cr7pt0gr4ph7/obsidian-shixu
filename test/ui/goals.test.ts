// @vitest-environment jsdom
// UI tests for openspec/specs/goals/spec.md
import { describe, expect, it } from "vitest";
import type { Goal } from "../../src/goals";
import type { Harness, SetupOptions } from "./harness";
import { GOALS, settle, setup, text } from "./harness";

const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .sx-task-line")!;
const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map((e) => text(e));
const suggestion = (label: string) => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === label)!;

/** A goal note path: `Ship v2` → `Shixu/Goals/Ship v2.md` */
const g = (name: string) => `${GOALS}/${name}.md`;
/** Goal notes with the given frontmatter lines (an empty string: no frontmatter) */
function goals(notes: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(notes).map(([name, fm]) => [g(name), fm ? `---\n${fm}\n---\n` : ""]));
}

/** Boot in "All" with these files (lists by name, goal notes by path) */
function boot(files: Record<string, string>, opts: SetupOptions = {}) {
  return setup({ ...opts, files, settings: { ...ALL, ...(opts.settings ?? {}) } });
}

function goal(h: Harness, name: string): Goal | undefined {
  return h.store.goals.find((x) => x.name === name);
}

const chips = (h: Harness, title: string) => h.$$(":scope > .sx-task-line .sx-task-goal", h.row(title));
const chipTexts = (h: Harness, title: string) => chips(h, title).map((c) => text(c));

async function openDetail(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.detail).not.toBeNull();
  return h.detail!;
}
const goalInput = (root: ParentNode) => root.querySelector<HTMLInputElement>(".sx-goal-input")!;
const pills = (root: ParentNode) => [...root.querySelectorAll(".sx-goal-pill-name")].map((e) => text(e).replace(/^◎ /, ""));

describe("goals", () => {
  describe("goal notes", () => {
    // @tg: verifies:: [[openspec:goals#Goal notes#Goal note]]
    it("reads every note in the goal folder as a goal named like the file", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      expect(h.store.goals.map((x) => x.name)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal notes#Nested goal note]]
    it("reads notes in subfolders of the goal folder", async () => {
      const h = await boot({ Home: "", [g("2027/Read 12 books")]: "" });
      expect(h.store.goals.map((x) => x.name)).toEqual(["Read 12 books"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal notes#Note without frontmatter]]
    it("reads a note without frontmatter as an active goal without a period", async () => {
      const h = await boot({ Home: "", [g("Learn piano")]: "Practice daily.\n" });
      expect(goal(h, "Learn piano")).toMatchObject({ state: "active", period: null, start: null, end: null });
    });

    // @tg: verifies:: [[openspec:goals#Goal notes#Notes elsewhere are not goals]]
    it("does not read notes outside the goal folder", async () => {
      const h = await boot({ Home: "", "Projects/Ship v2.md": "" });
      expect(h.store.goals).toEqual([]);
    });
  });

  describe("goal properties", () => {
    // @tg: verifies:: [[openspec:goals#Goal properties#Properties of a goal]]
    it("reads the period, target and unit", async () => {
      const h = await boot({ Home: "", ...goals({ "Read 12 books": "period: 2027\ntarget: 12\nunit: books" }) });
      expect(goal(h, "Read 12 books")).toMatchObject({ period: { key: "2027" }, target: 12, unit: "books" });
    });

    // @tg: verifies:: [[openspec:goals#Goal properties#Chinese property names]]
    it("reads the built-in Chinese property names with English settings", async () => {
      const h = await boot({ Home: "", ...goals({ 读书: "周期: 2027-Q1\n目标值: 12" }) });
      expect(goal(h, "读书")).toMatchObject({ period: { key: "2027-Q1" }, target: 12 });
    });

    // @tg: verifies:: [[openspec:goals#Goal properties#Unreadable target]]
    it("ignores a target that is not a number", async () => {
      const h = await boot({ Home: "", ...goals({ Many: "target: many" }) });
      expect(goal(h, "Many")!.target).toBeNull();
    });

    // @tg: verifies:: [[openspec:goals#Goal properties#Other properties are kept]]
    it("ignores other properties and keeps the note unchanged", async () => {
      const text0 = "---\nperiod: 2027-Q1\nowner: Ana\n---\n";
      const h = await boot({ Home: "", [g("Ship v2")]: text0 });
      expect(goal(h, "Ship v2")).toMatchObject({ period: { key: "2027-Q1" } });
      expect(h.vault.text(g("Ship v2"))).toBe(text0);
    });
  });

  describe("goal period", () => {
    const cases: [string, string, string | null, string | null][] = [
      ["Quarter", "period: 2027-Q1", "2027-01-01", "2027-03-31"],
      ["Month", "period: 2027-02", "2027-02-01", "2027-02-28"],
      ["Year written as a number", "period: 2027", "2027-01-01", "2027-12-31"],
      ["Lenient quarter", "period: 2027q2", "2027-04-01", "2027-06-30"],
      ["Custom range", "start: 2027-01-15\nend: 2027-04-10", "2027-01-15", "2027-04-10"],
      ["Dates win over the period", "period: 2027-Q1\nend: 2027-04-10", null, "2027-04-10"],
      ["Unreadable period", "period: spring", null, null],
    ];
    // @tg: verifies:: [[openspec:goals#Goal period#Quarter]]
    // @tg: verifies:: [[openspec:goals#Goal period#Month]]
    // @tg: verifies:: [[openspec:goals#Goal period#Year written as a number]]
    // @tg: verifies:: [[openspec:goals#Goal period#Lenient quarter]]
    // @tg: verifies:: [[openspec:goals#Goal period#Custom range]]
    // @tg: verifies:: [[openspec:goals#Goal period#Dates win over the period]]
    // @tg: verifies:: [[openspec:goals#Goal period#Unreadable period]]
    it.each(cases)("%s", async (_name, fm, start, end) => {
      const h = await boot({ Home: "", ...goals({ G: fm }) });
      expect(goal(h, "G")).toMatchObject({ start, end });
    });
  });

  describe("goal state", () => {
    // @tg: verifies:: [[openspec:goals#Goal state#Reached goal]]
    // @tg: verifies:: [[openspec:goals#Goal state#Chinese state word]]
    // @tg: verifies:: [[openspec:goals#Goal state#Unknown state word]]
    it("reads the state words, the built-in Chinese ones too, and anything else as active", async () => {
      const h = await boot({ Home: "", ...goals({ A: "state: reached", B: "state: 已放弃", C: "state: paused", D: "" }) });
      expect(["A", "B", "C", "D"].map((n) => goal(h, n)!.state)).toEqual(["reached", "dropped", "active", "active"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal state#Configured state word]]
    it("reads a configured state word, ignoring case", async () => {
      const h = await boot({ Home: "", ...goals({ A: "state: Done" }) }, { settings: { goalNames: { period: "period", start: "start", end: "end", state: "state", target: "target", unit: "unit", active: "active", reached: "done", dropped: "dropped" } } });
      expect(goal(h, "A")!.state).toBe("reached");
    });
  });

  describe("goal names", () => {
    // @tg: verifies:: [[openspec:goals#Goal names#Create a goal]]
    it("creates an empty note in the goal folder, creating the folder", async () => {
      const h = await boot({ Home: "- [ ] a" });
      expect(h.vault.has(GOALS)).toBe(false);
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "Ship v2");
      await h.click(suggestion("New goalShip v2"));
      expect(h.vault.text(g("Ship v2"))).toBe("");
      expect(goal(h, "Ship v2")!.state).toBe("active");
    });

    // @tg: verifies:: [[openspec:goals#Goal names#Name with a link character]]
    it("rejects a name with a link character", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "Ship #2");
      await h.click(suggestion("New goalShip #2"));
      expect(h.notices.at(-1)).toMatch(/must not contain .*#/);
      expect(h.store.goals).toEqual([]);
    });

    // @tg: verifies:: [[openspec:goals#Goal names#Existing goal]]
    it("rejects the name of an existing goal, ignoring case", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      expect(await h.store.createGoal("ship V2")).toBeNull();
      expect(h.notices.at(-1)).toBe('A goal named "ship V2" already exists');
      expect(h.store.goals.map((x) => x.name)).toEqual(["Ship v2"]);
    });
  });

  describe("goal links of a task", () => {
    // @tg: verifies:: [[openspec:goals#Goal links of a task#Link by name]]
    // @tg: verifies:: [[openspec:goals#Goal links of a task#Several goals]]
    it("links a task to the goals its links resolve to", async () => {
      const h = await boot({ Home: "- [ ] Write release notes [goal::[[Ship v2]]]\n- [ ] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]]", ...goals({ "Ship v2": "", "Learn Rust": "" }) });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list).map((x) => x.name)).toEqual(["Ship v2"]);
      expect(h.store.goalsOf(list.tasks[1], list).map((x) => x.name)).toEqual(["Ship v2", "Learn Rust"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal links of a task#Link by path with an alias]]
    it("resolves a link by path with an alias", async () => {
      const h = await boot({ Home: "- [ ] Finish Dune [goal::[[Shixu/Goals/2027/Read 12 books|Books]]]", [g("2027/Read 12 books")]: "" });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list).map((x) => x.name)).toEqual(["Read 12 books"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal links of a task#Unknown goal]]
    it("keeps a link to an unknown goal", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Old goal]]]\n- [ ] zz" });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list)).toEqual([]);
      expect(chipTexts(h, "a")).toEqual(["◎ Old goal"]);
      await h.click(h.$(".sx-circle", h.row("zz"))!);
      expect(h.lines("Home")[0]).toBe("- [ ] a [goal::[[Old goal]]]");
    });

    // @tg: verifies:: [[openspec:goals#Goal links of a task#Link to a note outside the goal folder]]
    it("treats a link to a note outside the goal folder as an unknown goal", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", "Projects/Ship v2.md": "" });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list)).toEqual([]);
      expect(chips(h, "a")[0].classList.contains("is-dim")).toBe(true);
    });

    // @tg: verifies:: [[openspec:goals#Goal links of a task#Goal on a subtask]]
    it("links a subtask, not its parent", async () => {
      const h = await boot({ Home: "- [ ] Release\n  - [ ] Write changelog [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      const list = h.store.list("Home")!;
      const [release] = list.tasks;
      expect(h.store.goalsOf(release, list)).toEqual([]);
      expect(h.store.goalsOf(release.children[0], list).map((x) => x.name)).toEqual(["Ship v2"]);
    });
  });

  describe("goal chips on task rows", () => {
    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Chip after the tags]]
    it("shows the chip after the tags and not the field in the title", async () => {
      const h = await boot({ Home: "- [ ] Write release notes #work [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      const row = h.row("Write release notes");
      const meta = [...row.querySelectorAll(":scope > .sx-task-line .sx-task-meta > span")].map((e) => text(e));
      expect(meta.slice(0, 2)).toEqual(["#work", "◎ Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Two goals]]
    it("shows the chips in the order of the links", async () => {
      const h = await boot({ Home: "- [ ] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]]", ...goals({ "Ship v2": "", "Learn Rust": "" }) });
      expect(chipTexts(h, "Port the parser")).toEqual(["◎ Ship v2", "◎ Learn Rust"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Reached goal]]
    it("dims the chip of a reached goal, with its state in the tooltip", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v1]]]", ...goals({ "Ship v1": "state: reached" }) });
      const [chip] = chips(h, "a");
      expect(chip.classList.contains("is-dim")).toBe(true);
      expect(chip.getAttribute("aria-label")).toBe("Ship v1 (reached)");
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Unknown goal]]
    it("dims the chip of an unknown goal, saying its note is missing", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Old goal]]]" });
      const [chip] = chips(h, "a");
      expect(chip.classList.contains("is-dim")).toBe(true);
      expect(chip.getAttribute("aria-label")).toBe("No goal note 'Old goal'");
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Chip on a subtask row]]
    it("shows a subtask's chip on its own row only", async () => {
      const h = await boot({ Home: "- [ ] Release\n  - [ ] Write changelog [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      await h.click(h.$(".sx-chevron", h.row("Release"))!);
      expect(chipTexts(h, "Release")).toEqual([]);
      expect(chipTexts(h, "Write changelog")).toEqual(["◎ Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Alias is not shown]]
    it("shows the goal's name, not the alias", async () => {
      const h = await boot({ Home: "- [ ] Finish Dune [goal::[[Shixu/Goals/2027/Read 12 books|Books]]]", [g("2027/Read 12 books")]: "" });
      expect(chipTexts(h, "Finish Dune")).toEqual(["◎ Read 12 books"]);
    });
  });

  describe("goals in the drawer", () => {
    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Add a goal]]
    it("adds a goal typed by name with Enter and saves at once", async () => {
      const h = await boot({ Home: "- [ ] Write release notes 📅 2026-12-20", ...goals({ "Ship v2": "" }) });
      const d = await openDetail(h, "Write release notes");
      await h.type(goalInput(d), "ship v2");
      await h.press("Enter", {}, goalInput(d));
      expect(pills(d)).toEqual(["Ship v2"]);
      expect(goalInput(d).value).toBe("");
      expect(h.lines("Home")).toEqual(["- [ ] Write release notes 📅 2026-12-20 [goal::[[Ship v2]]]"]);
      expect(h.detail).not.toBeNull();
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Remove a goal]]
    it("removes a goal with the pill's ×", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]] [goal::[[Learn Rust]]]", ...goals({ "Ship v2": "", "Learn Rust": "" }) });
      const d = await openDetail(h, "a");
      await h.click(d.querySelectorAll(".sx-goal-rm")[0]);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Learn Rust]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Open the goal note]]
    it("opens the goal note from the pill's name", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      const d = await openDetail(h, "a");
      await h.click(d.querySelector(".sx-goal-pill-name")!);
      expect(h.app.workspace.openedLinks.at(-1)).toMatchObject({ link: "Ship v2" });
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Goal already linked]]
    it("ignores a goal the task already has", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "Ship v2");
      await h.press("Enter", {}, goalInput(d));
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Ship v2]]]"]);
      expect(h.store.goals.length).toBe(1);
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Unknown text]]
    it("clears other text when the input is left", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "Fly");
      await h.blur(goalInput(d));
      expect(goalInput(d).value).toBe("");
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
      expect(h.store.goals).toEqual([]);
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Remove an unknown goal]]
    it("removes a link to an unknown goal", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Old goal]]]" });
      const d = await openDetail(h, "a");
      expect(d.querySelector(".sx-goal-pill")!.classList.contains("is-dim")).toBe(true);
      await h.click(d.querySelector(".sx-goal-rm")!);
      expect(h.lines("Home")).toEqual(["- [ ] a"]);
    });
  });

  describe("goal suggestions", () => {
    // @tg: verifies:: [[openspec:goals#Goal suggestions#Suggest by prefix]]
    it("suggests matching goals, prefix matches first, then New goal", async () => {
      const h = await boot({ Home: "- [ ] a", ...goals({ "Ship v2": "", "Membership drive": "", "Learn Rust": "" }) });
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "ship");
      expect(suggestions()).toEqual(["Ship v2", "Membership drive", "New goalship"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal suggestions#Past goals are not suggested]]
    it("suggests only active goals", async () => {
      const h = await boot({ Home: "- [ ] a", ...goals({ "Ship v1": "state: reached", "Ship v2": "" }) });
      const d = await openDetail(h, "a");
      goalInput(d).focus();
      await settle();
      expect(suggestions()).toEqual(["Ship v2", "New goal"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal suggestions#Chosen goals are not suggested]]
    it("leaves out the goals already chosen", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "", "Learn Rust": "" }) });
      const d = await openDetail(h, "a");
      goalInput(d).focus();
      await settle();
      expect(suggestions()).toEqual(["Learn Rust", "New goal"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal suggestions#New goal from typed text]]
    it("creates a goal named like the typed text and links the task", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const d = await openDetail(h, "a");
      await h.type(goalInput(d), "Run a half marathon");
      await h.click(suggestion("New goalRun a half marathon"));
      expect(h.vault.has(g("Run a half marathon"))).toBe(true);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Run a half marathon]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal suggestions#New goal without text]]
    it("asks for the name when New goal is picked without text", async () => {
      const h = await boot({ Home: "- [ ] a" });
      const d = await openDetail(h, "a");
      goalInput(d).focus();
      await settle();
      await h.click(suggestion("New goal"));
      expect(h.modal.titleEl.textContent).toBe("New goal");
      const input = h.modal.contentEl.querySelector<HTMLInputElement>("input")!;
      input.value = "Learn Rust";
      await h.press("Enter", {}, input);
      expect(h.vault.has(g("Learn Rust"))).toBe(true);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Learn Rust]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal suggestions#Escape closes the suggestions only]]
    it("closes only the suggestions with Escape", async () => {
      const h = await boot({ Home: "- [ ] a", ...goals({ "Ship v2": "" }) });
      const d = await openDetail(h, "a");
      goalInput(d).focus();
      await settle();
      expect(suggestions().length).toBeGreaterThan(0);
      await h.press("Escape", {}, goalInput(d));
      expect(suggestions()).toEqual([]);
      expect(h.detail).not.toBeNull();
    });
  });

  describe("goals in the new task dialog", () => {
    const m = (h: Harness) => h.modal.contentEl;
    async function openDialog(h: Harness) {
      await h.click(h.$(".sx-header-add")!);
      await h.advance(30);
      return m(h);
    }

    // @tg: verifies:: [[openspec:goals#Goals in the new task dialog#Task with a goal]]
    it("links the new task to the chosen goal", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      const dlg = await openDialog(h);
      await h.type(dlg.querySelector<HTMLInputElement>(".sx-add-title-inp")!, "Write release notes");
      await h.type(goalInput(dlg), "Ship");
      await h.click(suggestion("Ship v2"));
      expect(pills(dlg)).toEqual(["Ship v2"]);
      await h.click(h.button("Create task", dlg));
      expect(h.lines("Home")).toEqual(["- [ ] Write release notes [goal::[[Ship v2]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Goals in the new task dialog#New goal in the dialog]]
    it("creates a goal from the dialog at once, also when it is cancelled", async () => {
      const h = await boot({ Home: "" });
      const dlg = await openDialog(h);
      await h.type(goalInput(dlg), "Learn Rust");
      await h.click(suggestion("New goalLearn Rust"));
      await h.click(h.button("Cancel", dlg));
      expect(goal(h, "Learn Rust")).toBeDefined();
      expect(h.lines("Home")).toEqual([]);
    });
  });

  describe("goal notes change outside the plugin", () => {
    // @tg: verifies:: [[openspec:goals#Goal notes change outside the plugin#Rename in the file explorer]]
    it("follows a goal note renamed in the file explorer", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      h.app.fileManager.updateLinks = true;
      await h.app.fileManager.renameFile(h.vault.getAbstractFileByPath(g("Ship v2"))!, g("Ship 2.0"));
      await h.advance(300);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Ship 2.0]]]"]);
      expect(chipTexts(h, "a")).toEqual(["◎ Ship 2.0"]);
      expect(chips(h, "a")[0].classList.contains("is-dim")).toBe(false);
    });

    // @tg: verifies:: [[openspec:goals#Goal notes change outside the plugin#Edit the state in the editor]]
    it("dims the chip when the state is changed in the editor", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      expect(chips(h, "a")[0].classList.contains("is-dim")).toBe(false);
      await h.vault.externalModify(g("Ship v2"), "---\nstate: reached\n---\n");
      await h.advance(300);
      expect(chips(h, "a")[0].classList.contains("is-dim")).toBe(true);
    });

    // @tg: verifies:: [[openspec:goals#Goal notes change outside the plugin#Goal note deleted]]
    it("shows the links of a deleted goal note as unknown goals", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      await h.vault.delete(h.vault.getAbstractFileByPath(g("Ship v2"))!);
      await h.advance(300);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Ship v2]]]"]);
      expect(chips(h, "a")[0].getAttribute("aria-label")).toBe("No goal note 'Ship v2'");
    });
  });
});
