// @vitest-environment jsdom
// UI tests for openspec/specs/goals/spec.md
import { describe, expect, it, vi } from "vitest";
import { Menu } from "obsidian";
import type { Goal } from "../../src/features/goals/goals";
import type { Harness, SetupOptions } from "./harness";
import { GOALS, settle, setup, text } from "./harness";

const ALL = { defaultSection: "list" as const, autoPostpone: false, hideDone: false, hideDoneByView: { tasks: false, plan: false, month: false } };
const line = (row: HTMLElement) => row.querySelector<HTMLElement>(":scope > .qx-task-line")!;
const suggestions = () => [...document.querySelectorAll(".suggestion-container .suggestion-item")].map((e) => text(e));
const suggestion = (label: string) => [...document.querySelectorAll<HTMLElement>(".suggestion-container .suggestion-item")].find((e) => text(e) === label)!;

/** A goal note path: `Ship v2` → `Projects/Goals/Ship v2.md` */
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

const chips = (h: Harness, title: string) => h.$$(":scope > .qx-task-line .qx-task-goal", h.row(title));
const chipTexts = (h: Harness, title: string) => chips(h, title).map((c) => text(c));

async function openDetail(h: Harness, title: string) {
  await h.click(line(h.row(title)));
  expect(h.detail).not.toBeNull();
  return h.detail!;
}
const goalInput = (root: ParentNode) => root.querySelector<HTMLInputElement>(".qx-goal-input")!;
const pills = (root: ParentNode) => [...root.querySelectorAll(".qx-goal-pill-name")].map((e) => text(e).replace(/^◎ /, ""));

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
      const h = await boot({ Home: "- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]", [g("2027/Read 12 books")]: "" });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list).map((x) => x.name)).toEqual(["Read 12 books"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal links of a task#Unknown goal]]
    it("keeps a link to an unknown goal", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Old goal]]]\n- [ ] zz" });
      const list = h.store.list("Home")!;
      expect(h.store.goalsOf(list.tasks[0], list)).toEqual([]);
      expect(chipTexts(h, "a")).toEqual(["◎ Old goal"]);
      await h.click(h.$(".qx-circle", h.row("zz"))!);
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
      const meta = [...row.querySelectorAll(":scope > .qx-task-line .qx-task-meta > span")].map((e) => text(e));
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
      await h.click(h.$(".qx-chevron", h.row("Release"))!);
      expect(chipTexts(h, "Release")).toEqual([]);
      expect(chipTexts(h, "Write changelog")).toEqual(["◎ Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal chips on task rows#Alias is not shown]]
    it("shows the goal's name, not the alias", async () => {
      const h = await boot({ Home: "- [ ] Finish Dune [goal::[[Projects/Goals/2027/Read 12 books|Books]]]", [g("2027/Read 12 books")]: "" });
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
      await h.click(d.querySelectorAll(".qx-goal-rm")[0]);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Learn Rust]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Goals in the drawer#Open the goal note]]
    it("opens the goal note from the pill's name", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      const d = await openDetail(h, "a");
      await h.click(d.querySelector(".qx-goal-pill-name")!);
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
      expect(d.querySelector(".qx-goal-pill")!.classList.contains("is-dim")).toBe(true);
      await h.click(d.querySelector(".qx-goal-rm")!);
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
      await h.click(h.$(".qx-header-add")!);
      await h.advance(30);
      return m(h);
    }

    // @tg: verifies:: [[openspec:goals#Goals in the new task dialog#Task with a goal]]
    it("links the new task to the chosen goal", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      const dlg = await openDialog(h);
      await h.type(dlg.querySelector<HTMLInputElement>(".qx-add-title-inp")!, "Write release notes");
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

  // ---------- The "Goals" section ----------

  describe("goals section", () => {
    // @tg: verifies:: [[openspec:goals#Goals section#Order of the cards]]
    it("orders the cards by the end of their period, goals without one last", async () => {
      const h = await boot({ Home: "", ...goals({ "Read 12 books": "period: 2027", "Ship v2": "period: 2027-Q1", "Learn piano": "" }) });
      await openGoals(h);
      expect(cardNames(h)).toEqual(["Ship v2", "Read 12 books", "Learn piano"]);
    });

    // @tg: verifies:: [[openspec:goals#Goals section#No goals]]
    it("shows No goals yet and a New goal button without goals", async () => {
      const h = await boot({ Home: "" });
      await openGoals(h);
      expect(text(h.$(".qx-goals-empty-text"))).toBe("No goals yet");
      await h.click(h.$(".qx-goals-empty .qx-goals-new")!);
      expect(h.modal.titleEl.textContent).toBe("New goal");
    });

    // @tg: verifies:: [[openspec:goals#Goals section#Search]]
    it("narrows the cards with the search", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "", "Read 12 books": "" }) });
      await openGoals(h);
      await h.type(h.$(".qx-header .qx-search") as HTMLInputElement, "ship");
      expect(cardNames(h)).toEqual(["Ship v2"]);
    });
  });

  describe("search of the goals", () => {
    // @tg: verifies:: [[openspec:goals#Goals section#Search of its own]]
    it("keeps its text apart from the task boards' search", async () => {
      const h = await boot({ Home: "- [ ] Send invoice\n- [ ] Other", ...goals({ "Ship v2": "" }) });
      const box = () => h.$(".qx-header .qx-search") as HTMLInputElement;
      h.ctx.setSection("all");
      await settle();
      await h.type(box(), "invoice");
      await openGoals(h);
      expect(box().value).toBe("");
      expect(cardNames(h)).toEqual(["Ship v2"]);
      await h.type(box(), "ship");
      h.ctx.setSection("all");
      await settle();
      expect(box().value).toBe("invoice");
      expect(h.titles()).toEqual(["Send invoice"]);
    });
  });

  describe("goal card", () => {
    // @tg: verifies:: [[openspec:goals#Goal card#Card of a goal]]
    it("shows the name, period, time left, bar, figures and open task", async () => {
      const h = await boot(
        { Home: "- [x] a [goal::[[Ship v2]]] ✅ 2026-12-18\n- [x] b [goal::[[Ship v2]]] ✅ 2026-12-17\n- [ ] c [goal::[[Ship v2]]]", ...goals({ "Ship v2": "period: 2027-Q1" }) },
        { now: "2026-12-19T10:00" }
      );
      await openGoals(h);
      const c = card(h, "Ship v2");
      expect(text(c.querySelector(".qx-goal-name"))).toBe("Ship v2");
      expect(text(c.querySelector(".qx-goal-period"))).toBe("Q1 2027");
      expect(text(c.querySelector(".qx-goal-left"))).toBe("Starts in 13 days");
      expect(bar(c)).toBe("67%");
      expect(figures(c)).toBe("2 of 3 tasks");
      expect(h.titles(c)).toEqual(["c"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal card#Open the note]]
    it("opens the goal note from its name", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      await h.click(card(h, "Ship v2").querySelector(".qx-goal-name")!);
      expect(h.app.workspace.leaves.flatMap((l) => l.opened.map((o) => o.path))).toContain(g("Ship v2"));
    });

    // @tg: verifies:: [[openspec:goals#Goal card#New task for a goal]]
    it("opens New task with the goal chosen from +", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      await h.click(card(h, "Ship v2").querySelector(".qx-goal-add")!);
      expect(h.modal.titleEl.textContent).toBe("New task");
      expect(pills(h.modal.contentEl)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal card#Period labels]]
    it("labels months, ranges and end dates", async () => {
      const h = await boot({ Home: "", ...goals({ A: "period: 2027-03", B: "start: 2027-01-15\nend: 2027-04-10", C: "end: 2027-04-10" }) });
      await openGoals(h);
      expect(["A", "B", "C"].map((n) => text(card(h, n).querySelector(".qx-goal-period")))).toEqual(["Mar 2027", "2027-01-15 – 2027-04-10", "Until 2027-04-10"]);
    });

    // @tg: verifies:: [[openspec:goals#Goal card#Goal without a period]]
    it("shows neither a period nor a time left without a period", async () => {
      const h = await boot({ Home: "", ...goals({ "Learn piano": "" }) });
      await openGoals(h);
      const c = card(h, "Learn piano");
      expect(c.querySelector(".qx-goal-period")).toBeNull();
      expect(c.querySelector(".qx-goal-left")).toBeNull();
    });
  });

  describe("work items of a goal", () => {
    const SHIP = goals({ "Ship v2": "", "Learn Rust": "" });
    async function figuresOf(files: Record<string, string>, name = "Ship v2") {
      const h = await boot({ ...files, ...SHIP });
      await openGoals(h);
      return figures(card(h, name));
    }

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Tasks from several lists]]
    it("counts tasks from all lists", async () => {
      expect(await figuresOf({ Work: "- [ ] a [goal::[[Ship v2]]]", Plugin: "- [x] b [goal::[[Ship v2]]] ✅ 2026-12-04" })).toBe("1 of 2 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Subtask with its own link]]
    it("counts a subtask that names the goal, not its parent", async () => {
      const h = await boot({ Home: "- [ ] Release\n  - [ ] Write changelog [goal::[[Ship v2]]]", ...SHIP });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("0 of 1 task");
      expect(h.titles(card(h, "Ship v2"))).toEqual(["Write changelog"]);
    });

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Subtasks of a linked task]]
    it("does not count the subtasks of a linked task", async () => {
      expect(await figuresOf({ Home: "- [ ] Release [goal::[[Ship v2]]]\n  - [ ] Tag\n  - [ ] Publish" })).toBe("0 of 1 task");
    });

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Task and subtask both linked]]
    it("counts a task and its subtask that both name the goal", async () => {
      expect(await figuresOf({ Home: "- [ ] Release [goal::[[Ship v2]]]\n  - [ ] Write changelog [goal::[[Ship v2]]]" })).toBe("0 of 2 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Failed task]]
    it("does not count failed tasks", async () => {
      expect(await figuresOf({ Home: "- [-] a [goal::[[Ship v2]]] ❌ 2026-12-04\n- [ ] b [goal::[[Ship v2]]]" })).toBe("0 of 1 task");
    });

    // @tg: verifies:: [[openspec:goals#Work items of a goal#Task with two goals]]
    it("counts a task for both goals it names", async () => {
      const files = { Home: "- [x] Port the parser [goal::[[Ship v2]]] [goal::[[Learn Rust]]] ✅ 2026-12-04" };
      expect(await figuresOf(files, "Ship v2")).toBe("1 of 1 task");
      expect(await figuresOf(files, "Learn Rust")).toBe("1 of 1 task");
    });
  });

  describe("goal progress", () => {
    const lines = (n: number, status: string, extra = "") => Array.from({ length: n }, (_, i) => `- [${status}] ${status === "x" ? "d" : "o"}${i} [goal::[[Ship v2]]]${extra}`).join("\n");

    // @tg: verifies:: [[openspec:goals#Goal progress#Done and open]]
    it("shows completed of completed and open work items", async () => {
      const h = await boot({ Home: `${lines(14, "x", " ✅ 2026-12-04")}\n${lines(8, " ")}`, ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      expect(bar(card(h, "Ship v2"))).toBe("64%");
      expect(figures(card(h, "Ship v2"))).toBe("14 of 22 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Goal progress#Repeating task]]
    it("leaves open repeating tasks out of the bar and lists them with their rule", async () => {
      const h = await boot({
        Home: "- [x] Long run 📅 2026-12-12 🔁 every week [goal::[[Half marathon]]] ✅ 2026-12-12\n- [ ] Long run 📅 2026-12-19 🔁 every week [goal::[[Half marathon]]]\n- [ ] Register [goal::[[Half marathon]]]",
        ...goals({ "Half marathon": "" }),
      });
      await openGoals(h);
      const c = card(h, "Half marathon");
      expect(bar(c)).toBe("50%");
      expect(figures(c)).toBe("1 of 2 tasks");
      expect(text(c.querySelector(".qx-goal-repeat"))).toBe("↻ Long run (Weekly)");
    });

    // @tg: verifies:: [[openspec:goals#Goal progress#All done]]
    it("is full when every work item is completed", async () => {
      const h = await boot({ Home: lines(3, "x", " ✅ 2026-12-04"), ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      expect(bar(card(h, "Ship v2"))).toBe("100%");
      expect(figures(card(h, "Ship v2"))).toBe("3 of 3 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Goal progress#No work items]]
    it("is empty without work items", async () => {
      const h = await boot({ Home: "", ...goals({ "Learn piano": "" }) });
      await openGoals(h);
      expect(bar(card(h, "Learn piano"))).toBe("0%");
      expect(figures(card(h, "Learn piano"))).toBe("No tasks yet");
    });
  });

  describe("goal target", () => {
    const done = (n: number, goalName: string) => Array.from({ length: n }, (_, i) => `- [x] t${i} [goal::[[${goalName}]]] ✅ 2026-12-04`).join("\n");

    // @tg: verifies:: [[openspec:goals#Goal target#Books read]]
    it("shows completed work items against the target", async () => {
      const h = await boot({ Home: `${done(5, "Read 12 books")}\n- [ ] a [goal::[[Read 12 books]]]\n- [ ] b [goal::[[Read 12 books]]]`, ...goals({ "Read 12 books": "target: 12\nunit: books" }) });
      await openGoals(h);
      expect(bar(card(h, "Read 12 books"))).toBe("42%");
      expect(figures(card(h, "Read 12 books"))).toBe("5 / 12 books");
    });

    // @tg: verifies:: [[openspec:goals#Goal target#Without a unit]]
    it("leaves out a missing unit", async () => {
      const h = await boot({ Home: done(1, "G"), ...goals({ G: "target: 4" }) });
      await openGoals(h);
      expect(bar(card(h, "G"))).toBe("25%");
      expect(figures(card(h, "G"))).toBe("1 / 4");
    });

    // @tg: verifies:: [[openspec:goals#Goal target#Above the target]]
    it("stops the bar at 100% above the target", async () => {
      const h = await boot({ Home: done(13, "G"), ...goals({ G: "target: 12\nunit: books" }) });
      await openGoals(h);
      expect(bar(card(h, "G"))).toBe("100%");
      expect(figures(card(h, "G"))).toBe("13 / 12 books");
    });

    // @tg: verifies:: [[openspec:goals#Goal target#Repeating task counts every time]]
    it("counts every completed occurrence of a repeating task", async () => {
      const runs = [1, 2, 3].map((d) => `- [x] Run 📅 2026-12-0${d} 🔁 every day [goal::[[Run 20 times]]] ✅ 2026-12-0${d}`).join("\n");
      const h = await boot({ Home: `${runs}\n- [ ] Run 📅 2026-12-04 🔁 every day [goal::[[Run 20 times]]]`, ...goals({ "Run 20 times": "target: 20\nunit: runs" }) });
      await openGoals(h);
      expect(bar(card(h, "Run 20 times"))).toBe("15%");
      expect(figures(card(h, "Run 20 times"))).toBe("3 / 20 runs");
    });
  });

  describe("time left", () => {
    const cases: [string, string, string, string][] = [
      ["Weeks left", "2027-02-17", "period: 2027-Q1", "6 weeks left"],
      ["Days left", "2027-03-28", "period: 2027-Q1", "3 days left"],
      ["Months left", "2027-01-20", "period: 2027", "11 months left"],
      ["Last day", "2027-03-31", "period: 2027-Q1", "Ends today"],
      ["Ended", "2027-04-03", "period: 2027-Q1", "Ended 3 days ago"],
      ["Not started", "2026-12-19", "period: 2027-Q1", "Starts in 13 days"],
    ];
    // @tg: verifies:: [[openspec:goals#Time left#Weeks left]]
    // @tg: verifies:: [[openspec:goals#Time left#Days left]]
    // @tg: verifies:: [[openspec:goals#Time left#Months left]]
    // @tg: verifies:: [[openspec:goals#Time left#Last day]]
    // @tg: verifies:: [[openspec:goals#Time left#Ended]]
    // @tg: verifies:: [[openspec:goals#Time left#Not started]]
    it.each(cases)("%s", async (name, now, fm, expected) => {
      const h = await boot({ Home: "", ...goals({ G: fm }) }, { now: `${now}T10:00` });
      await openGoals(h);
      const left = card(h, "G").querySelector(".qx-goal-left")!;
      expect(text(left)).toBe(expected);
      expect(left.classList.contains("is-ended")).toBe(name === "Ended");
    });
  });

  describe("next tasks of a goal", () => {
    const FIVE = "- [ ] a 📅 2026-12-22 [goal::[[Ship v2]]]\n- [ ] b 📅 2026-12-20 [goal::[[Ship v2]]]\n- [ ] c [goal::[[Ship v2]]]\n- [ ] d 📅 2026-12-21 [goal::[[Ship v2]]]\n- [ ] e 📅 2027-01-05 [goal::[[Ship v2]]]";

    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Next three]]
    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Show more]]
    it("lists the next three open tasks by date, and the rest after Show more", async () => {
      const h = await boot({ Home: FIVE, ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      const c = () => card(h, "Ship v2");
      expect(h.titles(c())).toEqual(["b", "d", "a"]);
      expect(text(c().querySelector(".qx-goal-more-tasks"))).toBe("Show 2 more");
      await h.click(c().querySelector(".qx-goal-more-tasks")!);
      expect(h.titles(c())).toEqual(["b", "d", "a", "e", "c"]);
      expect(text(c().querySelector(".qx-goal-more-tasks"))).toBe("Show fewer");
    });

    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Complete from the card]]
    it("completes a task from its circle on the card", async () => {
      const h = await boot({ Home: "- [x] a [goal::[[Ship v2]]] ✅ 2026-12-04\n- [ ] b [goal::[[Ship v2]]]\n- [ ] c [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("1 of 3 tasks");
      await h.click(h.$(".qx-circle", h.row("b", card(h, "Ship v2")))!);
      expect(h.lines("Home")[1]).toBe("- [x] b [goal::[[Ship v2]]] ✅ 2026-12-05");
      expect(figures(card(h, "Ship v2"))).toBe("2 of 3 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Menu of a task row]]
    it("opens the task menu on a task row and the goal menu on the rest of the card", async () => {
      const h = await boot({ Home: "- [ ] b [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      const row = h.row("b", card(h, "Ship v2"));
      await h.contextmenu(row);
      const titles = h.menu.titles();
      expect(titles).toContain("Mark failed");
      expect(titles).not.toContain("Rename goal");
      h.menu.hide();
      await h.click(row.querySelector<HTMLElement>(".qx-task-more")!);
      expect(h.menu.titles()).toEqual(titles);
      h.menu.hide();
      await h.contextmenu(card(h, "Ship v2"));
      expect(h.menu.titles()).toContain("Rename goal");
    });

    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Long-press on a task row]]
    it("opens only the task menu on a long-press on a task row", async () => {
      const h = await boot({ Home: "- [ ] b [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) }, { coarse: true });
      await openGoals(h);
      const shown = vi.spyOn(Menu.prototype, "showAtPosition");
      await h.touch(h.row("b", card(h, "Ship v2")), { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(shown).toHaveBeenCalledTimes(1);
      expect(h.menu.titles()).toContain("Mark failed");
      shown.mockRestore();
    });

    // @tg: verifies:: [[openspec:goals#Next tasks of a goal#Subtask as a work item]]
    it("opens the drawer of the parent task for a subtask", async () => {
      const h = await boot({ Home: "- [ ] Release\n  - [ ] Write changelog [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      await h.click(line(h.row("Write changelog", card(h, "Ship v2"))));
      expect(h.detail).not.toBeNull();
      expect((h.$("textarea.qx-detail-title", h.detail!) as HTMLTextAreaElement).value).toBe("Release");
    });
  });

  describe("neglected goals", () => {
    // @tg: verifies:: [[openspec:goals#Neglected goals#Nothing completed]]
    it("marks a goal whose last completion is older than N days", async () => {
      const h = await boot({ Home: "- [x] a [goal::[[Half marathon]]] ✅ 2027-02-01\n- [ ] b [goal::[[Half marathon]]]", ...goals({ "Half marathon": "" }) }, { now: "2027-02-22T10:00" });
      await openGoals(h);
      expect(text(card(h, "Half marathon").querySelector(".qx-goal-neglected"))).toBe("Nothing completed for 3 weeks");
    });

    // @tg: verifies:: [[openspec:goals#Neglected goals#Recent completion]]
    it("does not mark a goal with a recent completion and open work", async () => {
      const h = await boot({ Home: "- [x] a [goal::[[Ship v2]]] ✅ 2027-02-10\n- [ ] b [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) }, { now: "2027-02-22T10:00" });
      await openGoals(h);
      expect(card(h, "Ship v2").querySelector(".qx-goal-neglected")).toBeNull();
    });

    // @tg: verifies:: [[openspec:goals#Neglected goals#No open task]]
    it("marks a goal without an open work item", async () => {
      const h = await boot({ Home: "- [x] a [goal::[[Ship v2]]] ✅ 2026-12-04\n- [x] b [goal::[[Ship v2]]] ✅ 2026-12-04\n- [x] c [goal::[[Ship v2]]] ✅ 2026-12-04", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      expect(text(card(h, "Ship v2").querySelector(".qx-goal-neglected"))).toBe("No open task");
    });

    // @tg: verifies:: [[openspec:goals#Neglected goals#Never worked on]]
    it("counts from the start of the period without a completion", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Learn Rust]]]\n- [ ] b [goal::[[Learn Rust]]]", ...goals({ "Learn Rust": "period: 2027-Q1" }) }, { now: "2027-02-01T10:00" });
      await openGoals(h);
      expect(text(card(h, "Learn Rust").querySelector(".qx-goal-neglected"))).toBe("Nothing completed for 4 weeks");
    });

    // @tg: verifies:: [[openspec:goals#Neglected goals#Not started yet]]
    it("does not mark a goal whose period has not started", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "period: 2027-Q1" }) }, { now: "2026-12-19T10:00" });
      await openGoals(h);
      expect(card(h, "Ship v2").querySelector(".qx-goal-neglected")).toBeNull();
    });

    // @tg: verifies:: [[openspec:goals#Neglected goals#Turned off]]
    it("marks nothing with N at 0", async () => {
      const h = await boot({ Home: "", ...goals({ G: "" }) }, { settings: { goalNeglectDays: 0 } });
      await openGoals(h);
      expect(card(h, "G").querySelector(".qx-goal-neglected")).toBeNull();
    });
  });

  describe("end of a goal's period", () => {
    const ENDED = { now: "2027-04-03T10:00" };

    // @tg: verifies:: [[openspec:goals#End of a goal's period#Ended goal stays active]]
    it("keeps an ended goal active and offers Reached, Dropped and Extend", async () => {
      const note = "---\nperiod: 2027-Q1\n---\n";
      const h = await boot({ Home: "", [g("Ship v2")]: note }, ENDED);
      await openGoals(h);
      expect(h.vault.text(g("Ship v2"))).toBe(note);
      expect([...card(h, "Ship v2").querySelectorAll(".qx-goal-end-actions button")].map((b) => text(b))).toEqual(["Reached", "Dropped", "Extend"]);
    });

    // @tg: verifies:: [[openspec:goals#End of a goal's period#Mark reached]]
    it("sets the state with Reached and moves the goal to Past goals", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "period: 2027-Q1" }) }, ENDED);
      await openGoals(h);
      await h.click(h.button("Reached", card(h, "Ship v2")));
      expect(h.vault.text(g("Ship v2"))).toBe("---\nperiod: 2027-Q1\nstate: reached\n---\n");
      expect(cardNames(h)).toEqual([]);
      expect(text(h.$(".qx-goals-past-toggle"))).toBe("Past goals (1)");
    });

    // @tg: verifies:: [[openspec:goals#End of a goal's period#Extend a quarter]]
    it("extends a quarter to the quarter of today", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "period: 2027-Q1" }) }, ENDED);
      await openGoals(h);
      await h.click(h.button("Extend", card(h, "Ship v2")));
      expect(h.vault.text(g("Ship v2"))).toBe("---\nperiod: 2027-Q2\n---\n");
      expect(text(card(h, "Ship v2").querySelector(".qx-goal-period"))).toBe("Q2 2027");
    });

    // @tg: verifies:: [[openspec:goals#End of a goal's period#Extend long after the end]]
    it("extends a month long after its end to the month of today", async () => {
      const h = await boot({ Home: "", ...goals({ G: "period: 2027-03" }) }, { now: "2027-08-10T10:00" });
      await openGoals(h);
      await h.click(h.button("Extend", card(h, "G")));
      expect(h.vault.text(g("G"))).toBe("---\nperiod: 2027-08\n---\n");
    });

    // @tg: verifies:: [[openspec:goals#End of a goal's period#Extend an end date]]
    it("asks for a new end date for a goal with an end date", async () => {
      const h = await boot({ Home: "", ...goals({ G: "end: 2027-04-10" }) }, { now: "2027-04-12T10:00" });
      await openGoals(h);
      await h.click(h.button("Extend", card(h, "G")));
      const input = h.modal.contentEl.querySelector<HTMLInputElement>("input")!;
      expect(input.type).toBe("date");
      input.value = "2027-05-15";
      await h.press("Enter", {}, input);
      expect(h.vault.text(g("G"))).toBe("---\nend: 2027-05-15\n---\n");
    });
  });

  describe("past goals", () => {
    const FILES = {
      Home: [...Array.from({ length: 9 }, (_, i) => `- [x] s${i} [goal::[[Ship v1]]] ✅ 2026-09-01`), "- [x] p0 [goal::[[Learn piano]]] ✅ 2026-06-01", "- [x] p1 [goal::[[Learn piano]]] ✅ 2026-06-01", ...Array.from({ length: 8 }, (_, i) => `- [ ] q${i} [goal::[[Learn piano]]]`)].join("\n"),
      ...goals({ "Ship v1": "period: 2026-Q3\nstate: reached", "Learn piano": "period: 2026\nstate: dropped" }),
    };

    // @tg: verifies:: [[openspec:goals#Past goals#Past goals group]]
    // @tg: verifies:: [[openspec:goals#Past goals#Collapsed at first]]
    it("lists the reached and dropped goals in a collapsed group, latest end first", async () => {
      const h = await boot(FILES);
      await openGoals(h);
      const toggle = h.$(".qx-goals-past-toggle")!;
      expect(text(toggle)).toBe("Past goals (2)");
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(h.$$(".qx-goal-card.is-past")).toEqual([]);
      await h.click(toggle);
      const past = h.$$(".qx-goal-card.is-past");
      expect(past.map((c) => [text(c.querySelector(".qx-goal-name")), text(c.querySelector(".qx-goal-state")), text(c.querySelector(".qx-goal-period")), figures(c)])).toEqual([
        ["Learn piano", "Dropped", "2026", "2 of 10 tasks"],
        ["Ship v1", "Reached", "Q3 2026", "9 of 9 tasks"],
      ]);
      expect(past[0].querySelector(".qx-task, .qx-goal-neglected")).toBeNull();
    });

    // @tg: verifies:: [[openspec:goals#Past goals#No past goals]]
    it("hides the group when every goal is active", async () => {
      const h = await boot({ Home: "", ...goals({ A: "" }) });
      await openGoals(h);
      expect(h.$(".qx-goals-past-toggle")).toBeNull();
    });
  });

  describe("new goal dialog", () => {
    const NOW = { now: "2026-12-19T10:00" };
    const dlg = (h: Harness) => h.modal.contentEl;
    async function openNewGoal(h: Harness) {
      await openGoals(h);
      await h.click(h.$(".qx-header .qx-goals-new")!);
      return dlg(h);
    }
    const kinds = (m: HTMLElement) => [...m.querySelectorAll<HTMLElement>(".qx-goal-kinds .qx-add-pill")];
    const kind = (m: HTMLElement, label: string) => kinds(m).find((p) => text(p.querySelector(".qx-pill-label")) === label)!;
    const chosenKind = (m: HTMLElement) => kinds(m).filter((p) => p.getAttribute("aria-checked") === "true").map((p) => text(p.querySelector(".qx-pill-label")));

    // @tg: verifies:: [[openspec:goals#New goal dialog#Quarterly goal]]
    it("creates a goal for a quarter", async () => {
      const h = await boot({ Home: "" }, NOW);
      const m = await openNewGoal(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, "Ship v2");
      await h.change(m.querySelector<HTMLSelectElement>(".qx-goal-year")!, "2027");
      await h.change(m.querySelector<HTMLSelectElement>(".qx-goal-quarter")!, "1");
      await h.click(h.button("Create", m));
      expect(h.vault.text(g("Ship v2"))).toBe("---\nperiod: 2027-Q1\n---\n");
      expect(cardNames(h)).toEqual(["Ship v2"]);
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Current quarter preset]]
    it("starts with the current quarter", async () => {
      const h = await boot({ Home: "" }, NOW);
      const m = await openNewGoal(h);
      expect(chosenKind(m)).toEqual(["Quarter"]);
      expect(m.querySelector<HTMLSelectElement>(".qx-goal-year")!.value).toBe("2026");
      expect(m.querySelector<HTMLSelectElement>(".qx-goal-quarter")!.value).toBe("4");
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Custom range with a target]]
    it("writes the start and end dates, the target and the unit for a custom range", async () => {
      const h = await boot({ Home: "" }, NOW);
      const m = await openNewGoal(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, "Read 12 books");
      await h.click(kind(m, "Custom range"));
      await h.change(m.querySelector<HTMLInputElement>(".qx-goal-start")!, "2027-01-15");
      await h.change(m.querySelector<HTMLInputElement>(".qx-goal-end")!, "2027-10-31");
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-target")!, "12");
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-unit")!, "books");
      await h.click(h.button("Create", m));
      expect(h.vault.text(g("Read 12 books"))).toBe("---\nstart: 2027-01-15\nend: 2027-10-31\ntarget: 12\nunit: books\n---\n");
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#No period]]
    it("creates a note without frontmatter for no period and no target", async () => {
      const h = await boot({ Home: "" }, NOW);
      const m = await openNewGoal(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, "Learn piano");
      await h.click(kind(m, "None"));
      await h.click(h.button("Create", m));
      expect(h.vault.text(g("Learn piano"))).toBe("");
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Invalid target]]
    it("keeps the dialog open for a target that is not above zero", async () => {
      const h = await boot({ Home: "" }, NOW);
      const m = await openNewGoal(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, "G");
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-target")!, "0");
      await h.click(h.button("Create", m));
      expect(h.notices.at(-1)).toBe("The target must be a number above zero");
      expect(h.modals.length).toBe(1);
      expect(h.store.goals).toEqual([]);
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Edit a goal]]
    it("edits the period of a goal from its menu", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "period: 2027-Q1" }) }, NOW);
      await openGoals(h);
      await h.contextmenu(card(h, "Ship v2"));
      await h.chooseMenu("Edit goal");
      const m = dlg(h);
      expect(h.modal.titleEl.textContent).toBe("Edit goal");
      expect(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!.value).toBe("Ship v2");
      await h.click(kind(m, "Custom range"));
      await h.change(m.querySelector<HTMLInputElement>(".qx-goal-end")!, "2027-04-10");
      await h.click(h.button("Save", m));
      expect(h.vault.text(g("Ship v2"))).toBe("---\nend: 2027-04-10\n---\n");
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Rename in Edit goal]]
    it("renames the goal, its links included, and writes the other changes", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Ship v2]]]", ...goals({ "Ship v2": "period: 2027-Q1" }) }, NOW);
      await openGoals(h);
      await h.contextmenu(card(h, "Ship v2"));
      await h.chooseMenu("Edit goal");
      const m = dlg(h);
      await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, "Ship 2.0");
      await h.change(m.querySelector<HTMLSelectElement>(".qx-goal-quarter")!, "2");
      await h.click(h.button("Save", m));
      expect(h.modals).toHaveLength(0);
      expect(h.vault.has(g("Ship v2"))).toBe(false);
      expect(h.vault.text(g("Ship 2.0"))).toBe("---\nperiod: 2027-Q2\n---\n");
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Ship 2.0]]]"]);
      expect(cardNames(h)).toEqual(["Ship 2.0"]);
      // Undo takes back the period in the renamed note; the rename is not an undo step
      await h.store.undo();
      expect(h.vault.text(g("Ship 2.0"))).toBe("---\nperiod: 2027-Q1\n---\n");
    });

    // @tg: verifies:: [[openspec:goals#New goal dialog#Name not allowed in Edit goal]]
    it("keeps the dialog open and the note unchanged for a name that is not allowed", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "period: 2027-Q1", "Learn piano": "" }) }, NOW);
      await openGoals(h);
      await h.contextmenu(card(h, "Ship v2"));
      await h.chooseMenu("Edit goal");
      const m = dlg(h);
      await h.click(kind(m, "None"));
      for (const [name, notice] of [
        ["Learn piano", /already exists/],
        ["Ship #2", /must not contain/],
        ["", /must not be empty/],
      ] as const) {
        await h.type(m.querySelector<HTMLInputElement>(".qx-goal-name-input")!, name);
        await h.click(h.button("Save", m));
        expect(h.notices.at(-1)).toMatch(notice);
        expect(h.modals).toHaveLength(1);
      }
      expect(h.vault.text(g("Ship v2"))).toContain("period: 2027-Q1");
    });
  });

  describe("goal menu", () => {
    // @tg: verifies:: [[openspec:goals#Goal menu#Menu of an active goal]]
    it("offers the goal actions for an active goal, also from ⋯", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) });
      await openGoals(h);
      const ITEMS = ["Open note", "New task", "Edit goal", "Rename goal", "Mark reached", "Mark dropped", "Delete goal"];
      await h.contextmenu(card(h, "Ship v2"));
      expect(h.menu.titles()).toEqual(ITEMS);
      await h.click(card(h, "Ship v2").querySelector(".qx-goal-more")!);
      expect(h.menu.titles()).toEqual(ITEMS);
    });

    // @tg: verifies:: [[openspec:goals#Goal menu#Reactivate]]
    it("reactivates a past goal", async () => {
      const h = await boot({ Home: "", ...goals({ "Learn piano": "state: dropped" }) });
      await openGoals(h);
      await h.click(h.$(".qx-goals-past-toggle")!);
      await h.contextmenu(h.$(".qx-goal-card.is-past")!);
      await h.chooseMenu("Reactivate");
      expect(h.vault.text(g("Learn piano"))).toBe("---\nstate: active\n---\n");
      expect(cardNames(h)).toEqual(["Learn piano"]);
    });
  });

  describe("writing goal properties", () => {
    async function markVia(h: Harness, name: string, item: string) {
      await openGoals(h);
      await h.contextmenu(card(h, name));
      await h.chooseMenu(item);
    }

    // @tg: verifies:: [[openspec:goals#Writing goal properties#Other lines are kept]]
    it("changes only the line of the changed property", async () => {
      const h = await boot({ Home: "", [g("Ship v2")]: "---\nowner: Ana  # lead\nperiod: 2027-Q1\ntags: [goal]\n---\nWhy: ...\n" });
      await markVia(h, "Ship v2", "Mark reached");
      expect(h.vault.text(g("Ship v2"))).toBe("---\nowner: Ana  # lead\nperiod: 2027-Q1\ntags: [goal]\nstate: reached\n---\nWhy: ...\n");
    });

    // @tg: verifies:: [[openspec:goals#Writing goal properties#Note without frontmatter]]
    it("creates a frontmatter block in a note without one", async () => {
      const h = await boot({ Home: "", [g("Learn piano")]: "Practice daily." });
      await markVia(h, "Learn piano", "Mark dropped");
      expect(h.vault.text(g("Learn piano"))).toBe("---\nstate: dropped\n---\nPractice daily.");
    });

    // @tg: verifies:: [[openspec:goals#Writing goal properties#Configured names and words]]
    it("writes the configured property name and state word", async () => {
      const h = await boot({ Home: "", [g("G")]: "" }, { settings: { goalNames: { period: "period", start: "start", end: "end", state: "状态", target: "target", unit: "unit", active: "active", reached: "已达成", dropped: "dropped" } } });
      await markVia(h, "G", "Mark reached");
      expect(h.vault.text(g("G"))).toBe("---\n状态: 已达成\n---\n");
    });

    // @tg: verifies:: [[openspec:goals#Writing goal properties#Built-in name is replaced]]
    it("replaces a property under a built-in name with the configured name", async () => {
      const h = await boot({ Home: "", [g("G")]: "---\n状态: 进行中\n---\n" });
      await markVia(h, "G", "Mark reached");
      expect(h.vault.text(g("G"))).toBe("---\nstate: reached\n---\n");
    });
  });

  describe("renaming a goal", () => {
    async function rename(h: Harness, from: string, to: string) {
      await openGoals(h);
      await h.contextmenu(card(h, from));
      await h.chooseMenu("Rename goal");
      const input = h.modal.contentEl.querySelector<HTMLInputElement>("input")!;
      input.value = to;
      await h.press("Enter", {}, input);
    }
    const FILES = { Work: "- [ ] a [goal::[[Ship v2]]]", Plugin: "- [ ] b [goal::[[Ship v2]]]", ...goals({ "Ship v2": "" }) };

    // @tg: verifies:: [[openspec:goals#Renaming a goal#Rename]]
    it("renames the note and the links follow", async () => {
      const h = await boot(FILES);
      h.app.fileManager.updateLinks = true;
      await rename(h, "Ship v2", "Ship 2.0");
      expect(h.vault.has(g("Ship 2.0"))).toBe(true);
      expect(h.lines("Work")).toEqual(["- [ ] a [goal::[[Ship 2.0]]]"]);
      expect(h.lines("Plugin")).toEqual(["- [ ] b [goal::[[Ship 2.0]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Renaming a goal#Link updates turned off]]
    it("rewrites the links itself when Obsidian does not update them", async () => {
      const h = await boot(FILES);
      await rename(h, "Ship v2", "Ship 2.0");
      expect(h.lines("Work")).toEqual(["- [ ] a [goal::[[Ship 2.0]]]"]);
      expect(h.lines("Plugin")).toEqual(["- [ ] b [goal::[[Ship 2.0]]]"]);
      expect(h.store.canUndo).toBe(false);
    });

    // @tg: verifies:: [[openspec:goals#Renaming a goal#Invalid new name]]
    it("rejects an invalid new name", async () => {
      const h = await boot(FILES);
      await rename(h, "Ship v2", "Ship #2");
      expect(h.notices.at(-1)).toMatch(/must not contain/);
      expect(h.vault.has(g("Ship v2"))).toBe(true);
    });
  });

  describe("deleting a goal", () => {
    // @tg: verifies:: [[openspec:goals#Deleting a goal#Delete a goal]]
    it("moves the note to the trash after confirmation and keeps the links", async () => {
      const h = await boot({ Home: "- [ ] a [goal::[[Old goal]]]", ...goals({ "Old goal": "" }) });
      await openGoals(h);
      await h.contextmenu(card(h, "Old goal"));
      await h.chooseMenu("Delete goal");
      expect(h.modal.contentEl.textContent).toContain("1 task is linked");
      await h.click(h.button("Delete", h.modal.contentEl));
      expect(h.app.fileManager.trashed).toEqual([g("Old goal")]);
      expect(cardNames(h)).toEqual([]);
      expect(h.lines("Home")).toEqual(["- [ ] a [goal::[[Old goal]]]"]);
    });

    // @tg: verifies:: [[openspec:goals#Deleting a goal#Cancel]]
    it("keeps the goal when the confirmation is cancelled", async () => {
      const h = await boot({ Home: "", ...goals({ "Old goal": "" }) });
      await openGoals(h);
      await h.contextmenu(card(h, "Old goal"));
      await h.chooseMenu("Delete goal");
      await h.click(h.button("Cancel", h.modal.contentEl));
      expect(h.vault.has(g("Old goal"))).toBe(true);
    });
  });

  describe("open a goal's tasks", () => {
    // @tg: verifies:: [[openspec:goals#Open a goal's tasks#From the card to the tasks]]
    it("shows All filtered to the goal alone from the card's figures", async () => {
      const h = await boot({ Home: "- [ ] a #x [goal::[[Ship v2]]]\n- [ ] b #x", ...goals({ "Ship v2": "" }) });
      h.ctx.filters = [{ kind: "tag", value: "x", negated: false }];
      await openGoals(h);
      await h.click(card(h, "Ship v2").querySelector(".qx-goal-figures")!);
      expect(h.ctx.section).toBe("all");
      expect(h.ctx.filters).toEqual([{ kind: "goal", value: "Ship v2", negated: false }]);
      expect(h.titles()).toEqual(["a"]);
    });
  });

  describe("tasks of linked lists", () => {
    const website = (tasks: string, fm = 'goal: "[[Ship v2]]"') => ({ "Projects/Tasks/Website.md": `---\n${fm}\n---\n# Website\n\n${tasks}\n` });
    const SHIP = goals({ "Ship v2": "", "Learn Rust": "" });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#Tasks of the list count]]
    it("counts every top-level task of a linked list", async () => {
      const h = await boot({ ...website("- [x] Design ✅ 2026-12-04\n- [ ] Build\n- [ ] Launch"), ...SHIP });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("1 of 3 tasks");
    });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#List goal and own goal]]
    it("counts a task for its list's goal and its own, with a chip for its own only", async () => {
      const h = await boot({ ...website("- [ ] Port the parser [goal::[[Learn Rust]]]"), ...SHIP });
      expect(chipTexts(h, "Port the parser")).toEqual(["◎ Learn Rust"]);
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("0 of 1 task");
      expect(figures(card(h, "Learn Rust"))).toBe("0 of 1 task");
    });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#Named twice]]
    it("counts a task that also names the list's goal once", async () => {
      const h = await boot({ ...website("- [ ] Build [goal::[[Ship v2]]]"), ...SHIP });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("0 of 1 task");
    });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#Subtasks do not inherit]]
    it("does not count subtasks through their list", async () => {
      const h = await boot({ ...website("- [ ] Build\n  - [ ] Header\n  - [ ] Footer [goal::[[Ship v2]]]"), ...SHIP });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("0 of 2 tasks");
      expect(h.titles(card(h, "Ship v2"))).toEqual(["Build", "Footer"]);
    });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#New task in the list]]
    it("counts a new task of the list without writing a goal field", async () => {
      const h = await boot({ ...website("- [x] Design ✅ 2026-12-04\n- [ ] Build\n- [ ] Launch"), ...SHIP });
      await openGoals(h);
      expect(figures(card(h, "Ship v2"))).toBe("1 of 3 tasks");
      await h.store.addTask("Website", "Write copy");
      await settle();
      expect(figures(card(h, "Ship v2"))).toBe("1 of 4 tasks");
      expect(h.lines("Projects/Tasks/Website.md").at(-1)).toBe("- [ ] Write copy");
    });

    // @tg: verifies:: [[openspec:goals#Tasks of linked lists#Goal filter]]
    it("includes the tasks of a linked list in the goal filter", async () => {
      const h = await setup({ now: "2026-12-21T10:00", files: { ...website("- [ ] Build 📅 2026-12-21"), Home: "- [ ] Other 📅 2026-12-21", ...SHIP }, settings: { defaultSection: "week" } });
      h.ctx.filters = [{ kind: "goal", value: "Ship v2", negated: false }];
      await settle();
      expect(h.titles()).toEqual(["Build"]);
    });
  });

  describe("linked lists on the goal card", () => {
    const FILES = {
      "Projects/Tasks/Website.md": '---\ngoal: "[[Ship v2]]"\n---\n# Website\n\n- [ ] a\n',
      "Projects/Tasks/Plugin.md": '---\ngoal: "[[Ship v2]]"\n---\n# Plugin\n\n- [ ] b\n',
      Home: "- [ ] c",
      ...goals({ "Ship v2": "" }),
    };

    // @tg: verifies:: [[openspec:goals#Linked lists on the goal card#Linked list on the card]]
    it("names the linked lists with their icons", async () => {
      const h = await boot(FILES);
      await openGoals(h);
      const lists = [...card(h, "Ship v2").querySelectorAll(".qx-goal-list")];
      expect(lists.map((l) => text(l.querySelector(".qx-goal-list-name"))).sort()).toEqual(["Plugin", "Website"]);
      expect(lists.every((l) => l.querySelector(".qx-list-ic"))).toBe(true);
    });

    // @tg: verifies:: [[openspec:goals#Linked lists on the goal card#Open the list]]
    it("opens a list's section from the card", async () => {
      const h = await boot(FILES);
      await openGoals(h);
      await h.click(h.byText(".qx-goal-list", "Website", card(h, "Ship v2")));
      expect(h.ctx.section).toBe("single-list");
      expect(h.$(".qx-title")?.textContent).toBe("Website");
    });
  });

  describe("goals section on phones", () => {
    // @tg: verifies:: [[openspec:goals#Goals section on phones#Cards on a phone]]
    it("shows the cards one below the other with their buttons", async () => {
      const h = await boot({ Home: "", ...goals({ A: "", B: "" }) }, { width: 400, coarse: true });
      h.ctx.mobileNavOpen = true;
      await settle();
      await h.click(h.railItem("Goals"));
      expect(h.ctx.mobileNavOpen).toBe(false);
      expect(getComputedStyle(h.$(".qx-goals")!).flexDirection).toBe("column");
      for (const c of h.$$(".qx-goal-card")) {
        expect(getComputedStyle(c).width).toBe("100%");
        for (const sel of [".qx-goal-add", ".qx-goal-more"]) expect(getComputedStyle(c.querySelector(sel)!).display).not.toBe("none");
      }
    });

    // @tg: verifies:: [[openspec:goals#Goals section on phones#Goal menu by long press]]
    it("opens the goal menu on a long press", async () => {
      const h = await boot({ Home: "", ...goals({ "Ship v2": "" }) }, { coarse: true });
      await openGoals(h);
      await h.touch(card(h, "Ship v2"), { x: 5, y: 5 }, { x: 5, y: 5 }, 600);
      expect(h.menu.titles()).toContain("Rename goal");
    });
  });
});

async function openGoals(h: Harness) {
  await h.click(h.railItem("Goals"));
}
const card = (h: Harness, name: string) => h.$(`.qx-goal-card[data-goal="${name}"]`)!;
const cardNames = (h: Harness) => h.$$(".qx-goal-card:not(.is-past)").map((c) => c.dataset.goal);
const figures = (c: Element) => text(c.querySelector(".qx-goal-figures"));
const bar = (c: Element) => (c.querySelector(".qx-goal-fill") as HTMLElement).style.width;
