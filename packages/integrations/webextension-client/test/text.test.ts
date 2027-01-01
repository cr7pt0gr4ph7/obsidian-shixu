import { describe, expect, it } from "vitest";
import { cut, cutAtWord, oneLine, withoutHidden } from "#webextension-client/text";

describe("hidden characters", () => {
  it("are taken out, but line breaks, tabs and the joiners of emoji stay", () => {
    expect(withoutHidden("a\u0007b\u200bc\u202ed\u2066e\ufefff\u00adg\u0085")).toBe("abcdefg");
    expect(withoutHidden("a\r\nb\rc\td 👩‍💻")).toBe("a\nb\nc\td 👩‍💻");
  });

  it("leave no gap in a line", () => {
    expect(oneLine(" a \u200b b\r\n\n c\u00a0")).toBe("a b c");
  });
});

describe("cutting", () => {
  it("leaves a text that fits", () => {
    expect([cut("abc", 3), cutAtWord("a b", 3), cut("😀😀😀", 6)]).toEqual(["abc", "a b", "😀😀😀"]);
  });

  it("splits no emoji and stays within the limit, counted as the plugin does", () => {
    expect([cut("😀😀😀😀", 5), cut("😀😀😀😀", 6)]).toEqual(["😀😀…", "😀😀…"]);
    for (const text of ["😀".repeat(20), "a" + "😀".repeat(20), "abcdefgh😀 i"]) {
      for (const max of [8, 9, 10, 11]) {
        for (const result of [cut(text, max), cutAtWord(text, max)]) {
          expect(result.length).toBeLessThanOrEqual(max);
          expect(result).toMatch(/…$/);
          expect(result).not.toMatch(/\p{Surrogate}/u);
        }
      }
    }
  });

  it("cuts between words, but not away about half of the text", () => {
    expect(cutAtWord("one two three", 11)).toBe("one two…");
    expect(cutAtWord("a bcdefghijklmnop", 10)).toBe("a bcdefgh…");
  });

  it("keeps the last word if it just fits", () => {
    expect(cutAtWord("one two three", 9)).toBe("one two…");
  });
});
