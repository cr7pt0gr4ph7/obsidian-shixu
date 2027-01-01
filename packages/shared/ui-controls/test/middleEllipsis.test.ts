import { afterEach, describe, expect, it, vi } from "vitest";
import { tick } from "svelte";
import { fitInputText, middleEllipsis } from "#ui-controls/middleEllipsis";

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

describe("fitInputText", () => {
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
});
