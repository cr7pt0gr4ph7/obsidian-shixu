import { beforeEach, describe, expect, it, vi } from "vitest";
import { captureTab, chooseFrame } from "#chrome-extension/capture/captureTab";
import { LIMITS } from "@quiet-tasks/app-client";
import { toNewTask } from "#chrome-extension/capture/newTask";
import { readSelection } from "#chrome-extension/capture/readSelection";
import { linkToPassage } from "#chrome-extension/capture/textFragment";
import { fakeChrome } from "./chrome";

const page = { url: "https://example.com/bees?a=1#top", title: "About bees" };
const whole = { before: "", after: "" };
const selected = (text: string, more = {}) => ({ text, cut: whole, focus: "here" as const, main: true, ...more });
const fragment = (text: string, cut = whole) => linkToPassage("https://example.com/", text, cut).split(":~:text=")[1];

describe("task from a page", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#One line selected]]
  it("makes one selected line the title, with a link to the passage", () => {
    expect(toNewTask({ page, selection: selected("Bees dance") })).toEqual({
      text: "Bees dance",
      link: { url: "https://example.com/bees?a=1#top:~:text=Bees%20dance", title: "About bees" },
    });
  });

  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Several lines selected]]
  it("makes the first line the title and puts the whole text into the note", () => {
    const task = toNewTask({ page, selection: selected("\n  Bees   dance\r\nOften\n\n\n\nVery often \n") });
    expect(task).toMatchObject({ text: "Bees dance", note: "Bees dance\nOften\n\nVery often" });
  });

  it("cuts a long line between words and keeps all of it in the note", () => {
    const text = "word ".repeat(60).trim();
    const task = toNewTask({ page, selection: selected(text) });
    expect(task.text).toMatch(/^(word )+word…$/);
    expect(task.text.length).toBeLessThanOrEqual(120);
    expect(task.note).toBe(text);
  });

  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Hidden characters]]
  it("takes out hidden characters, also in the title of the page", () => {
    const task = toNewTask({ page: { ...page, title: "About \u202ebees\u0007" }, selection: selected("Be\u200bes \u200b dance\nof\ften \u2066now\u2069") });
    expect(task).toMatchObject({ text: "Bees dance", note: "Bees dance\nof ten now", link: { title: "About bees" } });
    expect(toNewTask({ page, selection: selected("\u200b") }).text).toBe("About bees");
  });

  it("does not cut an emoji in two", () => {
    expect(toNewTask({ page, selection: selected("😀".repeat(150)) }).text).toBe("😀".repeat(59) + "…");
  });

  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Nothing selected]]
  it("takes the title of the page if nothing is selected", () => {
    expect(toNewTask({ page })).toEqual({ text: "About bees", link: { url: page.url, title: "About bees" } });
    expect(toNewTask({ page: { ...page, title: "" } }).text).toBe(page.url);
  });

  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Address that must not leave the browser]]
  it("leaves out passwords in the address, and addresses that only open in this browser", () => {
    expect(toNewTask({ page: { ...page, url: "https://me:secret@example.com/" } }).link?.url).toBe("https://example.com/");
    for (const url of ["file:///home/a.html", "chrome://settings", "javascript:alert(1)", ""]) expect(toNewTask({ page: { ...page, url } }).link).toBeUndefined();
  });

  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Very long address]]
  it("drops the passage from an address that is too long, and puts an even longer address into the note", () => {
    const long = `https://example.com/${"a".repeat(LIMITS.url - 25)}`;
    expect(toNewTask({ page: { ...page, url: long }, selection: selected("Bees dance") }).link?.url).toBe(long);
    const longer = long + "a".repeat(100);
    const task = toNewTask({ page: { ...page, url: longer }, selection: selected("Bees\ndance") });
    expect(task.link).toBeUndefined();
    expect(task.note).toBe(`${longer}\n\nBees\ndance`);
  });

  it("keeps the note within the limit", () => {
    expect(toNewTask({ page, selection: selected("a b\n".repeat(9000)) }).note!.length).toBeLessThanOrEqual(LIMITS.note);
  });

  it("links to the page without a passage for text in a frame, a form field or the context menu", () => {
    for (const capture of [{ selection: selected("Bees", { main: false }) }, { selection: selected("Bees", { cut: null }) }, { menuText: "Bees" }])
      expect(toNewTask({ page, ...capture })).toEqual({ text: "Bees", link: { url: page.url, title: "About bees" } });
  });
});

describe("link to a passage", () => {
  // @tg: verifies:: [[openspec:chrome-extension#Task from a page#Selection cuts through words]]
  it("completes words that the selection cuts off", () => {
    expect(fragment("es dan", { before: "be", after: "ce" })).toBe("bees%20dance");
  });

  it("escapes what has a meaning in the fragment", () => {
    expect(fragment("a-b, c & d")).toBe("a%2Db%2C%20c%20%26%20d");
  });

  it("names a long or many-line passage by its first and last words", () => {
    expect(fragment("one two three four five six\nmiddle\nseven eight nine ten eleven twelve")).toBe("one%20two%20three%20four%20five,eight%20nine%20ten%20eleven%20twelve");
    expect(fragment("word ".repeat(40))).toBe("word%20word%20word%20word%20word,word%20word%20word%20word%20word");
  });

  it("replaces an earlier passage in the address", () => {
    expect(linkToPassage("https://example.com/#a:~:text=old", "new", whole)).toBe("https://example.com/#a:~:text=new");
  });
});

describe("selected text", () => {
  const frame = (frameId: number, text: string, focus: "here" | "inside" | "elsewhere" = "elsewhere") => ({ frameId, result: { text, cut: null, focus } });

  // @tg: verifies:: [[openspec:chrome-extension#Selected text#Selections in several frames]]
  it("takes the frame the user was last active in, not an older selection", () => {
    expect(chooseFrame([frame(0, "old", "inside"), frame(3, "new", "here")])?.text).toBe("new");
    expect(chooseFrame([frame(0, "", "here"), frame(3, "old")])).toBeUndefined();
    expect(chooseFrame([frame(0, "main"), frame(3, "old")])?.text).toBe("main");
    expect(chooseFrame([frame(0, "old", "inside")])).toBeUndefined();
  });

  it("takes the frame whose context menu was used", () => {
    expect(chooseFrame([frame(0, "main", "here"), frame(3, "frame")], 3)?.text).toBe("frame");
    expect(chooseFrame([frame(0, "main", "here")], 5)).toBeUndefined();
  });

  describe("in a page", () => {
    beforeEach(() => {
      getSelection()!.removeAllRanges();
      vi.spyOn(document, "hasFocus").mockReturnValue(true);
    });

    it("reads the selection and the cut-off words", () => {
      document.body.innerHTML = "<p>Honey bees dance</p>";
      getSelection()!.setBaseAndExtent(document.querySelector("p")!.firstChild!, 8, document.querySelector("p")!.firstChild!, 14);
      expect(readSelection()).toEqual({ text: "es dan", cut: { before: "be", after: "ce" }, focus: "here" });
    });

    it("reads the selection in a form field, but never in a password", () => {
      document.body.innerHTML = '<textarea>some text</textarea><input type="password" value="secret" />';
      for (const [field, text] of [["textarea", "some"], ["input", ""]]) {
        const input = document.querySelector<HTMLInputElement>(field)!;
        input.focus();
        input.setSelectionRange(0, 4);
        expect(readSelection()).toMatchObject({ text, cut: null });
      }
    });
  });

  // @tg: verifies:: [[openspec:chrome-extension#Selected text#Page that can't be read]]
  it("uses the text of the context menu where Chrome allows no script", async () => {
    const { chrome } = fakeChrome();
    chrome.scripting.executeScript.mockRejectedValue(new Error("Cannot access contents of the page"));
    const tab = { id: 1, url: page.url, title: "doc.pdf" } as chrome.tabs.Tab;
    const menu = { selectionText: "From the PDF", frameId: 4 } as chrome.contextMenus.OnClickData;
    expect(await captureTab(tab, menu)).toEqual({ text: "From the PDF", link: { url: page.url, title: "doc.pdf" } });
  });
});
