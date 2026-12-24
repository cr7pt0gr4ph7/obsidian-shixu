// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { tick } from "svelte";
import { fitInputText, middleEllipsis } from "#obsidian-plugin/view/controls/middleEllipsis";
import { setup, settle } from "../ui/harness";

const max = (n: number) => (s: string) => [...s].length <= n;

describe("middleEllipsis", () => {
  it.each([
    ["fits", "Garden", 6, "Garden"],
    ["even number of characters kept", "abcdefghij", 7, "abc…hij"],
    ["odd number of characters kept", "abcdefghij", 6, "abc…ij"],
    ["no spaces around the ellipsis", "Project alpha notes", 10, "Proje…otes"],
    ["spaces at the cut", "ab cdefg hi", 6, "ab…hi"],
    ["characters outside the BMP stay whole", "🏡🏡🏡🏡🏡🏡", 3, "🏡…🏡"],
    ["nothing fits", "abc", 0, "…"],
  ])("%s", (_, text, width, expected) => {
    expect(middleEllipsis(text, max(width))).toBe(expected);
  });
});

describe("list pill", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** Gives inputs `size.width` px and every character 10 px, which jsdom doesn't compute; returns a resize function */
  function fakeLayout() {
    const size = { width: 100 };
    const observers = new Set<() => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(readonly cb: () => void) {}
        observe() {
          observers.add(this.cb);
          this.cb();
        }
        disconnect() {
          observers.delete(this.cb);
        }
      }
    );
    vi.spyOn(HTMLInputElement.prototype, "clientWidth", "get").mockImplementation(() => size.width);
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ measureText: (s: string) => ({ width: s.length * 10 }) } as never);
    return async (width: number) => {
      size.width = width;
      observers.forEach((cb) => cb());
      await tick();
    };
  }

  it("shows the text again whenever the input's width changes, until detached", async () => {
    const resize = fakeLayout();
    const el = document.body.appendChild(document.createElement("input"));
    el.style.padding = "0";
    const shown: (string | null)[] = [];
    const detach = fitInputText("abcdefghijkl", (s) => shown.push(s))(el) as () => void;
    await resize(70);
    await resize(120);
    detach();
    el.remove();
    await resize(30);
    expect(shown).toEqual(["abcde…ijkl", "abc…jkl", null]);
  });

  // @tg: verifies:: [[openspec:task-detail#List selector#Long list name shortened in the middle]]
  // @tg: verifies:: [[openspec:task-detail#List selector#Full name while focused]]
  // @tg: verifies:: [[openspec:task-detail#List selector#Full name in the tooltip]]
  it("shows a long name shortened in the middle, and the full one with focus", async () => {
    const resize = fakeLayout();
    const name = "Garden plans for the summer 2027";
    const h = await setup({ now: "2026-12-21T10:00", files: { [name]: "- [ ] a 📅 2026-12-21" }, width: 1200 });
    await h.click(h.row("a").querySelector(".qx-task-line")!);
    await resize(154);
    const input = h.detail!.querySelector<HTMLInputElement>(".qx-detail-list-input")!;
    const short = () => h.detail!.querySelector<HTMLElement>(".qx-detail-list-short");
    expect(short()?.textContent).toMatch(/^Garden.*….*2027$/);
    expect(input.value).toBe(name);
    expect(getComputedStyle(short()!).display).not.toBe("none");
    // The tooltip of the pill and its input is the full name; what the input does is its description
    expect(input.getAttribute("aria-label")).toBe(name);
    expect(input.closest(".qx-detail-listpill")!.getAttribute("aria-label")).toBe(name);
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("Change list");
    input.focus();
    await settle();
    expect(getComputedStyle(short()!).display).toBe("none");
    expect([input.value, input.selectionStart, input.selectionEnd]).toEqual([name, 0, name.length]);
    input.blur();
    await resize(1000);
    expect(short()).toBeNull();
    expect(input.classList).not.toContain("is-shortened");
  });
});
