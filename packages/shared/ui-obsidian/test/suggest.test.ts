import { Platform, type App } from "obsidian";
import { describe, expect, it, vi } from "vitest";
import { FolderSuggest } from "#ui-obsidian/suggest/folder";
import { PickerSuggest, suggester } from "#ui-obsidian/suggest/picker";
import { setStableSuggestPopups, stableSuggestPopups } from "#ui-obsidian/suggest/placement";

class Names extends PickerSuggest<string> {
  readonly onEnter = vi.fn();
  constructor(input: HTMLInputElement) {
    super({} as App, input);
    this.onKeysWhileClosed(this.onEnter);
  }
  protected getSuggestions = () => [];
  renderSuggestion() {}
}

describe("PickerSuggest", () => {
  it("takes Enter while its suggestions are open, and leaves it to the input while they are closed", () => {
    const input = document.createElement("input");
    const names = new Names(input);
    const enter = new KeyboardEvent("keydown", { key: "Enter" });
    names.open();
    expect(input.classList).toContain("is-suggesting");
    expect(names.consumes(enter)).toBe(true);
    input.dispatchEvent(enter);
    expect(names.onEnter).not.toHaveBeenCalled();
    names.close();
    expect(input.classList).not.toContain("is-suggesting");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(names.onEnter).toHaveBeenCalledOnce();
  });

  it("closes with the input it is attached to", () => {
    const made = { close: vi.fn() };
    const use = vi.fn();
    const detach = suggester(() => made, use)(document.createElement("input")) as () => void;
    expect(use).toHaveBeenLastCalledWith(made);
    detach();
    expect(made.close).toHaveBeenCalledOnce();
    expect(use).toHaveBeenLastCalledWith(null);
  });
});

describe("FolderSuggest", () => {
  it("suggests the folders whose path contains the text, by path", () => {
    const folders = ["Projects/Tasks", "Memos", "Archive/tasks"].map((path) => ({ path }));
    const suggest = new FolderSuggest({ vault: { getAllFolders: () => folders } } as unknown as App, document.createElement("input"));
    const paths = (query: string) => (suggest as unknown as { getSuggestions(q: string): { path: string }[] }).getSuggestions(query).map((f) => f.path);
    expect(paths(" TASK ")).toEqual(["Archive/tasks", "Projects/Tasks"]);
  });
});

describe("stable popups", () => {
  it.each([
    ["on", true, true],
    ["desktop", true, false],
    ["mobile", false, true],
    ["off", false, false],
  ] as const)("setting %s: %s in the desktop app, %s in the mobile app", (choice, desktop, mobile) => {
    setStableSuggestPopups(choice);
    expect(stableSuggestPopups()).toBe(desktop);
    (Platform as { isMobile: boolean }).isMobile = true;
    expect(stableSuggestPopups()).toBe(mobile);
  });
});
