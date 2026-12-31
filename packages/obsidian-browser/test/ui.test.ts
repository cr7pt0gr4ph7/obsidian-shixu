// Menus, dialogs, suggestions, icons and tabs. The focus and the place on the page, which jsdom doesn't lay out, are
// checked in Chromium (packages/plugin/test/dev-page.test.ts)
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keymap } from "#obsidian-browser/keymap";
import { useLucideIcons } from "#obsidian-browser/lucide";
import { placeTooltip } from "#obsidian-browser/ui/tooltip";
import { keyboardHeight } from "#obsidian-browser/workspace/viewport";
import {
  AbstractInputSuggest,
  addIcon,
  App,
  getIcon,
  getIconIds,
  ItemView,
  Menu,
  Modal,
  Plugin,
  removeIcon,
  Scope,
  setIcon,
  Vault,
} from "#obsidian-browser/module";
import { MemoryStorage } from "#obsidian-browser/vault/memory";

const one = (selector: string) => document.querySelector<HTMLElement>(selector);
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
function press(key: string, init: KeyboardEventInit = {}) {
  const ev = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  (document.activeElement ?? document.body).dispatchEvent(ev);
  // A menu listens for keys from the moment after the one that opened it
  if (vi.isFakeTimers()) vi.advanceTimersByTime(1);
  return ev;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("Menu", () => {
  function open() {
    const chosen: string[] = [];
    const menu = new Menu();
    const add = (m: Menu, title: string) => m.addItem((i) => i.setTitle(title).onClick(() => chosen.push(title)));
    add(menu, "One");
    menu.addItem((i) => i.setTitle("Off").setDisabled(true));
    menu.addSeparator();
    menu.addItem((i) => {
      const sub = i.setTitle("More").setSubmenu();
      add(sub, "Inner");
      add(sub, "Second");
    });
    const onHide = vi.fn();
    menu.onHide(onHide);
    menu.showAtPosition({ x: 10, y: 20 });
    vi.advanceTimersByTime(1);
    const selected = () => all(".menu-item.selected .menu-item-title").map((el) => el.textContent);
    return { chosen, onHide, selected };
  }

  it("closes on Escape and on a click outside, but not on one inside", () => {
    const { onHide } = open();
    press("Escape");
    expect(one(".menu")).toBeNull();
    expect(onHide).toHaveBeenCalledOnce();

    open();
    one(".menu-separator")!.click();
    expect(one(".menu")).not.toBeNull();
    document.body.click();
    expect(one(".menu")).toBeNull();
  });

  it("is used with the keys, past disabled items and into a submenu", () => {
    const { chosen, selected } = open();
    press("ArrowDown");
    expect(selected()).toEqual(["One"]);
    press("ArrowDown");
    expect(selected()).toEqual(["More"]);
    press("ArrowRight");
    expect(selected()).toEqual(["More", "Inner"]);
    press("ArrowLeft");
    expect(all(".menu")).toHaveLength(1);
    press("Enter");
    press("ArrowUp");
    expect(selected()).toEqual(["More", "Second"]);
    press("Enter");
    expect(chosen).toEqual(["Second"]);
    expect(all(".menu")).toHaveLength(0);
  });

  it("closes when another one opens, and after a click on an item", () => {
    const first = open();
    const second = open();
    expect(all(".menu")).toHaveLength(1);
    expect(first.onHide).toHaveBeenCalledOnce();
    all(".menu-item")[1].click();
    expect(second.onHide).not.toHaveBeenCalled();
    all(".menu-item")[0].click();
    expect(second.chosen).toEqual(["One"]);
    expect(one(".menu")).toBeNull();
  });
});

describe("keys", () => {
  it("go to the scope on top and its parents, and to the page if those leave them", () => {
    const seen: string[] = [];
    const parent = new Scope();
    const scope = new Scope(parent);
    const uses = (name: string) => () => {
      seen.push(name);
      return false;
    };
    parent.register(["Mod"], "b", uses("parent"));
    scope.register([], "a", uses("scope"));
    keymap.pushScope(scope);
    const page = vi.fn();
    document.addEventListener("keydown", page);
    expect(press("a").defaultPrevented).toBe(true);
    press("b", { ctrlKey: true });
    expect(page).not.toHaveBeenCalled();
    press("b");
    expect(page).toHaveBeenCalledOnce();
    expect(seen).toEqual(["scope", "parent"]);
    document.removeEventListener("keydown", page);
    keymap.popScope(scope);
  });
});

describe("Modal", () => {
  it("closes with Escape, its button and a click beside it, once each", () => {
    const log: string[] = [];
    class Dialog extends Modal {
      onOpen() {
        log.push(`open ${this.contentEl.isConnected}`);
      }
      onClose() {
        log.push("close");
      }
    }
    const ways = [() => press("Escape"), () => one(".modal-close-button")!.click(), () => one(".modal-bg")!.click()];
    for (const close of ways) {
      const dialog = new Dialog(null).setTitle("Title").setContent("Text");
      dialog.open();
      expect(one(".modal-title")!.textContent).toBe("Title");
      close();
      dialog.close();
      expect(one(".modal-container")).toBeNull();
    }
    expect(log).toEqual(ways.flatMap(() => ["open true", "close"]));
  });

  it("gives the focus back, unless closing put it elsewhere", () => {
    const [a, b] = [document.createElement("input"), document.createElement("input")];
    document.body.append(a, b);
    a.focus();
    const dialog = new Modal(null);
    dialog.open();
    expect(document.activeElement).not.toBe(a);
    dialog.close();
    expect(document.activeElement).toBe(a);
    dialog.open();
    dialog.onClose = () => b.focus();
    dialog.close();
    expect(document.activeElement).toBe(b);
  });
});

describe("AbstractInputSuggest", () => {
  class Colors extends AbstractInputSuggest<string> {
    getSuggestions(query: string) {
      return ["red", "green", "grey"].filter((c) => c.startsWith(query));
    }
    renderSuggestion(value: string, el: HTMLElement) {
      el.textContent = value;
    }
  }

  it("suggests while typing, lets the keys choose, and closes when the field is left", async () => {
    const input = document.createElement("input");
    document.body.append(input);
    const chosen: string[] = [];
    const suggest = new Colors(null, input).onSelect((value) => {
      chosen.push(value);
      suggest.close();
    });
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event("input"));
      await vi.advanceTimersByTimeAsync(0);
    };
    input.focus();
    await type("g");
    expect(all(".suggestion-item").map((el) => el.textContent)).toEqual(["green", "grey"]);
    press("ArrowDown");
    press("Enter");
    expect(chosen).toEqual(["grey"]);
    expect(one(".suggestion-container")).toBeNull();
    await type("r");
    expect(one(".suggestion-container")).not.toBeNull();
    input.blur();
    expect(one(".suggestion-container")).toBeNull();
  });
});

describe("icons", () => {
  it("draws Lucide's, by either name, and those that were added", () => {
    useLucideIcons();
    const el = document.createElement("div");
    setIcon(el, "check-circle-2");
    expect(el.querySelector("svg.lucide-check-circle-2 circle")).not.toBeNull();
    setIcon(el, "lucide-calendar");
    expect(el.children).toHaveLength(1);
    expect(el.querySelector("svg.lucide-calendar rect")).not.toBeNull();
    addIcon("mine", '<circle r="5"/>');
    setIcon(el, "mine");
    expect(el.innerHTML).toBe('<svg viewBox="0 0 100 100" class="svg-icon mine"><circle r="5"></circle></svg>');
    removeIcon("mine");
    expect(getIcon("mine")).toBeNull();
    // Every id that is listed can be drawn
    expect(getIconIds()).toEqual(expect.arrayContaining(["lucide-a-arrow-down", "lucide-grid-3x3", "lucide-check-circle-2"]));
    expect(getIconIds().length).toBeGreaterThan(1000);
    expect(getIconIds().filter((id) => !getIcon(id))).toEqual([]);
  });
});

describe("tabs and views", () => {
  class Hello extends ItemView {
    getViewType() {
      return "hello";
    }
    getDisplayText() {
      return "Hello";
    }
    async onOpen() {
      this.contentEl.textContent = "Hi";
    }
  }
  const greet = vi.fn();
  class HelloPlugin extends Plugin {
    onload() {
      this.registerView("hello", (leaf) => new Hello(leaf));
      this.addCommand({ id: "greet", name: "Greet", hotkeys: [{ modifiers: ["Mod"], key: "g" }], callback: greet });
    }
  }
  const manifest = { id: "hello", name: "Hello", version: "1" };

  it("shows a plugin's view and runs its command by hotkey, and shows the view again after the plugin was off", async () => {
    vi.useRealTimers();
    const settled = () => new Promise((r) => setTimeout(r));
    const app = new App(new Vault(new MemoryStorage()));
    app.mount(document.body);
    await app.load();
    await app.enablePlugin(HelloPlugin, manifest);
    const leaf = app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: "hello", active: true });
    expect(app.workspace.getActiveViewOfType(Hello)).toBe(leaf.view);
    expect(one(".view-content")!.textContent).toBe("Hi");
    expect(press("g", { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(greet).toHaveBeenCalledOnce();

    app.disablePlugin("hello");
    await settled();
    expect(one(".view-content")).toBeNull();
    expect(app.commands.commands).toEqual({});
    await app.enablePlugin(HelloPlugin, manifest);
    await settled();
    expect(one(".view-content")!.textContent).toBe("Hi");
    await leaf.detach();
    expect(app.workspace.getLeavesOfType("hello")).toEqual([]);
  });

  it("fills the page with the view, and lays a note over it", async () => {
    vi.useRealTimers();
    const app = new App(new Vault(new MemoryStorage({ "Note.md": "text", "Other.md": "more" })));
    app.mount(document.body, { frame: false });
    await app.load();
    await app.enablePlugin(HelloPlugin, manifest);
    const leaf = app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: "hello", active: true });
    for (const part of [".workspace-ribbon", ".workspace-tab-header-container", ".mod-sidedock", ".status-bar"]) expect(one(part)).toBeNull();
    expect(app.workspace.getRightLeaf(false)).toBeNull();

    const shown = () => app.workspace.leaves.filter((l) => l.containerEl.style.display !== "none").map((l) => l.view!.getViewType());
    await app.workspace.openLinkText("Note", "");
    await app.workspace.openLinkText("Other", "");
    expect(shown()).toEqual(["markdown"]);
    expect(one(".markdown-source-text")!.textContent).toContain("more");
    one(".view-header-back")!.click();
    await new Promise((r) => setTimeout(r));
    expect(shown()).toEqual(["hello"]);
    expect(app.workspace.getLeavesOfType("hello")).toEqual([leaf]);

    // The view shown again, e.g. by a command, closes the note, too
    await app.workspace.openLinkText("Note", "");
    await app.workspace.revealLeaf(leaf);
    app.workspace.setActiveLeaf(leaf, { focus: true });
    await new Promise((r) => setTimeout(r));
    expect(shown()).toEqual(["hello"]);
    expect(app.workspace.getLeavesOfType("markdown")).toEqual([]);
  });
});

describe("placeTooltip", () => {
  const page = { width: 400, height: 300 };
  const size = { width: 100, height: 20 };
  const at = (left: number, top: number) => ({ left, top, width: 20, height: 20 });
  it.each([
    ["below", at(200, 100), "bottom", { left: 160, top: 126, placement: "bottom" }],
    ["above", at(200, 100), "top", { left: 160, top: 74, placement: "top" }],
    ["beside", at(200, 100), "right", { left: 226, top: 100, placement: "right" }],
    ["above where there is no room below", at(200, 275), "bottom", { left: 160, top: 249, placement: "top" }],
    ["to the left where there is no room to the right", at(370, 100), "right", { left: 264, top: 100, placement: "left" }],
    ["inside the page at its edge", at(0, 100), "bottom", { left: 4, top: 126, placement: "bottom" }],
  ] as const)("goes %s", (_, target, placement, expected) => {
    expect(placeTooltip(target, size, page, placement, 6)).toEqual(expected);
  });
});

describe("keyboardHeight", () => {
  it.each([
    ["a keyboard", 800, { height: 500, scale: 1 }, 300],
    ["a bar of the browser", 800, { height: 740, scale: 1 }, 0],
    ["zooming in", 800, { height: 400, scale: 2 }, 0],
  ])("with %s", (_, height, visible, expected) => {
    expect(keyboardHeight(height, visible)).toBe(expected);
  });
});
