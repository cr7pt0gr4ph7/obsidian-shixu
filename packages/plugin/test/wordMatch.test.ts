// Unit tests for src/view/suggest/match.ts: word-by-word matching and ranking of list suggestions
import { describe, expect, it } from "vitest";
import { matchWords, rankByWords, wordsOf } from "#obsidian-plugin/view/suggest/match";

// @tg: verifies:: [[openspec:task-lists#Word-by-word list matching]]
describe("word matching", () => {
  it("splits names into lower-case words at spaces and punctuation", () => {
    expect(wordsOf("Home  office/2026-Q4")).toEqual(["home", "office", "2026", "q4"]);
    expect(wordsOf("工作 清单")).toEqual(["工作", "清单"]);
    expect(wordsOf(" - ")).toEqual([]);
  });

  it("needs every typed word in a different word of the name", () => {
    expect(matchWords("Home office", "off ho")).not.toBeNull();
    expect(matchWords("Home office", "ho garden")).toBeNull();
    expect(matchWords("Home", "home home")).toBeNull();
    expect(matchWords("Home home", "home home")).not.toBeNull();
  });

  it.each([
    ["Home office", "home office", 0],
    ["Home office", "HOME   Office", 0],
    ["Home office", "ho off", 1],
    ["Work home office", "home office", 1],
    ["Home office desk", "desk home office", 2],
    ["Home office", "office home", 3],
  ])("ranks %s for %s in tier %i", (name, query, tier) => {
    expect(matchWords(name, query)?.tier).toBe(tier);
  });

  it("pairs typed words with name words so that the most stay in order", () => {
    // "a" could pair with the first "a", but pairing it with the last keeps both words in order
    expect(matchWords("a b a", "b a")?.tier).toBe(1);
    expect(matchWords("ab b a", "b a")).toMatchObject({ tier: 1, inner: 0 });
  });
});

describe("rankByWords", () => {
  const rank = (names: string[], query: string) => rankByWords(names, query);

  // @tg: verifies:: [[openspec:task-lists#Word-by-word list matching#Order of the tiers]]
  it("shows exact, in-order, partly in-order and out-of-order matches in that order", () => {
    const names = ["Office home", "Home office", "Garden", "Home shop office", "Desk home office", "Home desk office"];
    expect(rank(names, "home office")).toEqual(["Home office", "Home desk office", "Home shop office", "Desk home office", "Office home"]);
    expect(rank(["Office desk home", "Desk office home", "Home desk office", "Home office desk"], "home office desk")).toEqual([
      "Home office desk",
      // Two of three words in order
      "Home desk office",
      "Office desk home",
      // None in order
      "Desk office home",
    ]);
  });

  // @tg: verifies:: [[openspec:task-lists#Word-by-word list matching#Alphabetical tie-breaker]]
  it("breaks ties alphabetically, ignoring case and comparing numbers by value", () => {
    expect(rank(["work 10", "Work 9", "work b", "Work a"], "work")).toEqual(["Work 9", "work 10", "Work a", "work b"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Word-by-word list matching#Words at their start first]]
  it("prefers words that start with the typed text", () => {
    expect(rank(["Homework", "Wishlist", "Work"], "w")).toEqual(["Wishlist", "Work", "Homework"]);
  });

  // @tg: verifies:: [[openspec:task-lists#Word-by-word list matching#Name starting with the typed word first]]
  it("prefers a name that starts with the typed word, then fewer extra words", () => {
    expect(rank(["Old home", "Home office", "Home"], "ho")).toEqual(["Home", "Home office", "Old home"]);
    expect(rank(["Wishlist home", "Homework", "Home"], "hom")).toEqual(["Home", "Homework", "Wishlist home"]);
  });

  it("finds a typed word inside a name word", () => {
    expect(rank(["Homework", "Garden"], "work")).toEqual(["Homework"]);
    expect(rank(["工作清单", "购物"], "清单")).toEqual(["工作清单"]);
  });
});
