// @vitest-environment jsdom
// What the website's demo keeps in the browser. docs/website/test/demo.test.ts covers it together with the page
import { MemoryStorage } from "@quiet-tasks/obsidian-browser/vault/memory";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_KEYS } from "../dev/demoPage";
import { DemoState } from "../dev/demoState";

const KEY = `${DEMO_KEYS}1`;

function firstVisit() {
  const vault = new MemoryStorage();
  vault.put("List.md", "- [ ] One");
  const state = new DemoState(localStorage);
  state.start(vault);
  return { state, vault };
}
const text = async (vault: MemoryStorage | null) => new TextDecoder().decode(await vault!.read("List.md"));

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// @tg: [[decisions#Demo keeps its state in one entry]]
describe("DemoState", () => {
  it("saves a first visit at once, and later changes of files and of the device together", async () => {
    const { state, vault } = firstVisit();
    expect(await text(new DemoState(localStorage).vault)).toBe("- [ ] One");
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    await vault.write("List.md", "- [x] One");
    state.device.setItem("language", "de");
    state.device.setItem("language", "de");
    vi.runAllTimers();
    expect(setItem).toHaveBeenCalledTimes(1);
    const next = new DemoState(localStorage);
    expect([await text(next.vault), next.device.getItem("language")]).toEqual(["- [x] One", "de"]);
  });

  it("writes nothing while nothing changes", () => {
    const { state } = firstVisit();
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    state.save();
    new DemoState(localStorage).save();
    expect(setItem).not.toHaveBeenCalled();
  });

  it("stays in memory if not even the first state fits", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(firstVisit().state.saving).toBe("memory");
    expect(new DemoState(null).saving).toBe("memory");
  });

  it("does not bring back what was reset or replaced since", async () => {
    const { state, vault } = firstVisit();
    await vault.write("List.md", "- [ ] Two");
    localStorage.removeItem(KEY);
    state.save();
    expect(state.saving).toBe("outdated");
    expect(localStorage.length).toBe(0);
  });

  it.each(["", "null", "[]", '{"vault":[],"device":null}', '{"vault":[],"device":{"a":1}}', '{"vault":{},"device":{}}'])("leaves data alone that it can't read: %s", async (data) => {
    localStorage.setItem(KEY, data);
    const { state, vault } = firstVisit();
    await vault.write("List.md", "- [ ] Two");
    vi.runAllTimers();
    expect(state.saving).toBe("unreadable");
    expect(localStorage.getItem(KEY)).toBe(data);
  });
});
