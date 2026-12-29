// The hint manager (src/features/hints/manager.ts): statuses, pacing, known features, hosts, reset and saving
import { describe, expect, it } from "vitest";
import { once } from "#obsidian-plugin/features/hints/detectors";
import type { HintDefinition } from "#obsidian-plugin/features/hints/definitions";
import { HINT_PAUSE_MS, HintManager, MAX_SHOWINGS, type HintCardData, type HintHost } from "#obsidian-plugin/features/hints/manager";
import { normalizeHintSettings, type HintSettings } from "#obsidian-plugin/features/hints/state";

/** A hint triggered by `batch.entered` with `{ via }`-less data, known by `batch.action` */
function hint(id: string, placement: HintDefinition["placement"] = "view", trigger: HintDefinition["trigger"] = () => once((e) => e.name === "batch.entered")): HintDefinition {
  return {
    id,
    placement,
    target: "batch",
    text: (p) => `text of ${id}${p.x ? ` ${p.x}` : ""}`,
    trigger,
    known: () => once((e) => e.name === "batch.action"),
  };
}

function setup(defs: HintDefinition[], saved: unknown = {}) {
  let time = 1_000_000;
  const settings: { hints: HintSettings } = { hints: normalizeHintSettings(saved) };
  let saves = 0;
  const actions: string[] = [];
  const m = new HintManager(defs, () => settings.hints, () => void saves++, (action) => actions.push(action), () => time);
  const host = (can = true) => {
    const h = { card: null as HintCardData | null, can, env: {} } satisfies Record<string, unknown>;
    const api: HintHost = { canShow: () => h.can, env: () => h.env, show: (c) => (h.card = c), hide: () => (h.card = null) };
    return { h, api };
  };
  return {
    m,
    settings,
    actions,
    host,
    get saves() {
      return saves;
    },
    advance: (ms: number) => (time += ms),
    trigger: () => m.events.trigger("batch.entered", {}),
    known: () => m.events.trigger("batch.action", { action: "delete", count: 2 }),
  };
}

describe("hint manager", () => {
  // @tg: verifies:: [[openspec:usage-hints#Hint statuses]]
  it("shows a triggered hint in a host and records the showing", () => {
    const t = setup([hint("a")]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    expect(t.m.status("a")).toEqual({ enabled: true, disabledBy: null, shown: "never" });
    t.trigger();
    expect(h.card).toEqual({ id: "a", text: "text of a", target: "batch" });
    expect(t.m.status("a").shown).toBe("current");
    expect(t.settings.hints.state.a).toMatchObject({ shownCount: 1 });
    expect(typeof t.settings.hints.state.a.lastShown).toBe("string");
    expect(t.saves).toBeGreaterThan(0);
  });

  // @tg: verifies:: [[openspec:usage-hints#Hint card]]
  it("hands a hint's own buttons to the card and runs them only while it is shown", () => {
    const t = setup([{ ...hint("a"), actions: [{ action: "enable-tab-indents", label: () => "Turn on" }] }]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.m.act("a", "enable-tab-indents");
    t.trigger();
    expect(h.card?.actions).toEqual([{ action: "enable-tab-indents", label: "Turn on" }]);
    t.m.act("a", "enable-tab-indents");
    expect(t.actions).toEqual(["enable-tab-indents"]);
    expect(h.card).not.toBeNull();
  });

  it("reads a hint shown before as shown in a past session", () => {
    const t = setup([hint("a")], { state: { a: { shownCount: 1 } } });
    expect(t.m.status("a").shown).toBe("past");
  });

  // @tg: verifies:: [[openspec:usage-hints#Hint card#Got it]]
  // @tg: verifies:: [[openspec:usage-hints#Hint pacing#Once per session]]
  it("shows each hint at most once per session", () => {
    const t = setup([hint("a")]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    t.m.close("a", "got-it");
    expect(h.card).toBeNull();
    t.advance(HINT_PAUSE_MS * 2);
    t.trigger();
    expect(h.card).toBeNull();
    expect(t.m.status("a")).toMatchObject({ enabled: true, shown: "current" });
  });

  // @tg: verifies:: [[openspec:usage-hints#Hint card#Don't show again]]
  it("turns a hint off for good with Don't show again", () => {
    const t = setup([hint("a")]);
    t.m.registerHost("view", t.host().api);
    t.trigger();
    t.m.close("a", "never");
    expect(t.settings.hints.state.a.disabled).toBe("user");
    expect(t.m.status("a")).toMatchObject({ enabled: false, disabledBy: "user" });
  });

  // @tg: verifies:: [[openspec:usage-hints#Hint pacing#One hint at a time]]
  it("shows one hint at a time and waits for the pause before the next", () => {
    const t = setup([hint("a"), hint("b")]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    expect(h.card?.id).toBe("a");
    t.m.close("a", "got-it");
    expect(h.card).toBeNull();
    t.advance(HINT_PAUSE_MS - 1);
    t.m.events.trigger("newTask.opened", {});
    expect(h.card).toBeNull();
    t.advance(1);
    t.m.events.trigger("newTask.opened", {});
    expect(h.card?.id).toBe("b");
  });

  it("keeps a due hint until a host of its placement opens and can show it", () => {
    const t = setup([hint("k", "newTaskDialog")]);
    const view = t.host();
    t.m.registerHost("view", view.api);
    t.trigger();
    expect(view.h.card).toBeNull();
    const dialog = t.host(false);
    t.m.registerHost("newTaskDialog", dialog.api);
    expect(dialog.h.card).toBeNull();
    dialog.h.can = true;
    t.m.events.trigger("newTask.opened", {});
    expect(dialog.h.card?.id).toBe("k");
  });

  it("counts a card closed by its host as shown and starts the pause", () => {
    const t = setup([hint("a"), hint("b")]);
    const { api } = t.host();
    const unregister = t.m.registerHost("view", api);
    t.trigger();
    unregister();
    expect(t.m.shown).toBeNull();
    const other = t.host();
    t.m.registerHost("view", other.api);
    expect(other.h.card).toBeNull();
    t.advance(HINT_PAUSE_MS);
    t.m.events.trigger("newTask.opened", {});
    expect(other.h.card?.id).toBe("b");
  });

  // @tg: verifies:: [[openspec:usage-hints#Known features retire hints]]
  it("retires a hint whose feature is known, shown or not, and closes its card", () => {
    const t = setup([hint("a"), hint("b", "newTaskDialog")]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    expect(h.card?.id).toBe("a");
    t.known();
    expect(h.card).toBeNull();
    expect(t.settings.hints.state).toMatchObject({ a: { disabled: "known" }, b: { disabled: "known" } });
    expect(t.m.status("b")).toMatchObject({ enabled: false, disabledBy: "system", shown: "never" });
  });

  // @tg: verifies:: [[openspec:usage-hints#Known features retire hints]]
  it("never retires a hint without a known detector, and ignores a saved known for it", () => {
    const always: HintDefinition = { ...hint("a"), known: undefined };
    const t = setup([always], { state: { a: { disabled: "known" } } });
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    expect(t.m.status("a")).toMatchObject({ enabled: true, disabledBy: null });
    t.known();
    t.trigger();
    expect(h.card?.id).toBe("a");
    t.known();
    expect(h.card?.id).toBe("a");
  });

  // @tg: verifies:: [[openspec:usage-hints#Known features retire hints#Known while hints are off]]
  it("notices known features while hints are off, but shows nothing", () => {
    const t = setup([hint("a")], { enabled: false });
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    expect(h.card).toBeNull();
    t.known();
    expect(t.settings.hints.state.a.disabled).toBe("known");
    t.m.setEnabled(true);
    t.trigger();
    expect(h.card).toBeNull();
  });

  // @tg: verifies:: [[openspec:usage-hints#Hint statuses#Retired after three showings]]
  it("retires a hint after its third showing", () => {
    const t = setup([hint("a")], { state: { a: { shownCount: MAX_SHOWINGS - 1 } } });
    t.m.registerHost("view", t.host().api);
    t.trigger();
    t.m.close("a", "got-it");
    expect(t.settings.hints.state.a).toMatchObject({ shownCount: MAX_SHOWINGS, disabled: "exhausted" });
    expect(t.m.status("a").disabledBy).toBe("system");
  });

  it("treats a hint the system marks unavailable as disabled by the system", () => {
    const t = setup([{ ...hint("a"), available: () => false }]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    expect(h.card).toBeNull();
    expect(t.m.status("a")).toMatchObject({ enabled: false, disabledBy: "system" });
  });

  // @tg: verifies:: [[openspec:settings#Usage hint settings#Turning hints off]]
  it("closes the card when hints are turned off", () => {
    const t = setup([hint("a")]);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    t.m.setEnabled(false);
    expect(h.card).toBeNull();
    expect(t.settings.hints.enabled).toBe(false);
  });

  // @tg: verifies:: [[openspec:settings#Usage hint settings#Reset after confirmation]]
  // @tg: verifies:: [[openspec:settings#Usage hint settings#Reset keeps the toggle]]
  it("resets every hint to new without changing the toggle", () => {
    const t = setup([hint("a"), hint("b")], { enabled: false, state: { a: { disabled: "user", shownCount: 2 }, gone: { shownCount: 1 } } });
    t.m.reset();
    expect(t.settings.hints).toEqual({ enabled: false, state: {} });
    expect(t.m.status("a")).toEqual({ enabled: true, disabledBy: null, shown: "never" });
    t.m.setEnabled(true);
    const { h, api } = t.host();
    t.m.registerHost("view", api);
    t.trigger();
    expect(h.card?.id).toBe("a");
  });

  it("logs an error in a detector instead of throwing it into the caller", () => {
    const broken: HintDefinition = { ...hint("x"), trigger: () => ({ feed: () => { throw new Error("boom"); } }) };
    const t = setup([broken]);
    const error = console.error;
    const logged: unknown[] = [];
    console.error = (...args: unknown[]) => void logged.push(args);
    try {
      expect(() => t.trigger()).not.toThrow();
    } finally {
      console.error = error;
    }
    expect(logged).toHaveLength(1);
  });
});

describe("saved hint settings", () => {
  it("keeps valid entries and drops broken ones", () => {
    expect(normalizeHintSettings(undefined)).toEqual({ enabled: true, state: {} });
    expect(
      normalizeHintSettings({ enabled: false, state: { a: { disabled: "user", shownCount: 2, lastShown: "2026-12-05T10:00:00.000Z" }, b: { disabled: "nope" }, c: 3, d: { shownCount: -1 } } })
    ).toEqual({ enabled: false, state: { a: { disabled: "user", shownCount: 2, lastShown: "2026-12-05T10:00:00.000Z" } } });
  });
});
