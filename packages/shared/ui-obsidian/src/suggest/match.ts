/**
 * Word-by-word matching of typed text against names (e.g. list names), for the suggestions of an input.
 *
 * The text and each name are split into words (runs of letters and digits; case is ignored). A name matches when
 * every typed word can be paired with a different word of the name that starts with it, or failing that contains
 * it. Matches are ranked by, in this order:
 *
 * 1. The tier: the name equals the text; all words found in the typed order; some of them in the typed order; none
 *    in order (all words found, but in another order).
 * 2. How many typed words are only found inside a name word (fewer first): `work` finds `Work` before `Homework`.
 * 3. Whether the first word of the name matches the first typed word: `ho` finds `Home office` before `Old home`.
 * 4. How many words of the name were not typed (fewer first): `home` finds `Home` before `Home office`.
 * 5. The name, alphabetically.
 */

/** The words of a text: runs of letters, digits and combining marks, in lower case */
export function wordsOf(text: string): string[] {
  return text.toLowerCase().match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
}

/** How a name matches the typed words; a lower value sorts first in each field */
export type WordMatch = {
  /** 0: equal to the text, 1: all typed words in order, 2: some in order, 3: none in order */
  tier: number;
  /** Typed words that are only found inside a name word, not at its start */
  inner: number;
  /** 0 if the first typed word matches the first word of the name, else 1 */
  late: number;
  /** Words of the name that no typed word matches */
  extra: number;
};

/** Ways to pair at most this many typed words are tried; more are paired greedily (in typed order) */
const MAX_SEARCH_WORDS = 6;

/** The length of the longest increasing subsequence of `xs` (typed words found in the typed order) */
function inOrder(xs: number[]): number {
  const tails: number[] = [];
  for (const x of xs) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

function compareMatch(a: WordMatch, b: WordMatch): number {
  return a.tier - b.tier || a.inner - b.inner || a.late - b.late || a.extra - b.extra;
}

/**
 * How `name` matches the typed `query`, or null if some typed word is not found in it.
 * An empty query matches every name (tier 1).
 */
export function matchWords(name: string, query: string): WordMatch | null {
  const q = wordsOf(query);
  const n = wordsOf(name);
  if (q.join(" ") === n.join(" ")) return { tier: q.length ? 0 : 1, inner: 0, late: 0, extra: 0 };
  if (q.length > n.length) return null;

  // For each typed word, the name words it matches: 0 = at the start of the word, 1 = inside it
  const kinds = q.map((w) => n.map((nw) => (nw.startsWith(w) ? 0 : nw.includes(w) ? 1 : -1)));
  if (kinds.some((row) => row.every((k) => k < 0))) return null;

  const score = (pos: number[]): WordMatch => {
    const ordered = inOrder(pos);
    const tier = ordered === q.length ? 1 : ordered > 1 ? 2 : 3;
    const inner = pos.reduce((sum, p, i) => sum + kinds[i][p], 0);
    return { tier, inner, late: pos[0] === 0 ? 0 : 1, extra: n.length - q.length };
  };

  let best: WordMatch | null = null;
  const used = new Array<boolean>(n.length).fill(false);
  const pos: number[] = [];
  const search = q.length <= MAX_SEARCH_WORDS;
  const pair = (i: number): boolean => {
    if (i === q.length) {
      const s = score(pos);
      if (!best || compareMatch(s, best) < 0) best = s;
      return true;
    }
    // Prefer start-of-word matches, then the earliest name word
    const options = n
      .map((_, j) => j)
      .filter((j) => !used[j] && kinds[i][j] >= 0)
      .sort((a, b) => kinds[i][a] - kinds[i][b] || a - b);
    for (const j of options) {
      used[j] = true;
      pos.push(j);
      const done = pair(i + 1);
      pos.pop();
      used[j] = false;
      if (done && !search) return true;
    }
    return false;
  };
  pair(0);
  return best;
}

// @tg: implements:: [[openspec:task-lists#Word-by-word list matching]]
/**
 * The names that match the typed `query` word by word, best match first (see the module comment); names that
 * don't match are left out
 */
export function rankByWords(names: readonly string[], query: string): string[] {
  const scored: { name: string; match: WordMatch }[] = [];
  for (const name of names) {
    const match = matchWords(name, query);
    if (match) scored.push({ name, match });
  }
  scored.sort(
    (a, b) =>
      compareMatch(a.match, b.match) ||
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) ||
      (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
  );
  return scored.map((s) => s.name);
}

/** Whether every typed word is found in `text` (ignoring case) */
export function containsWords(text: string, query: string): boolean {
  const hay = text.toLowerCase();
  return wordsOf(query).every((w) => hay.includes(w));
}

/** The items whose text contains `query` (ignoring case), those that start with it first, else in their order */
export function prefixFirst<T>(items: readonly T[], query: string, textOf: (x: T) => string): T[] {
  const q = query.toLowerCase();
  const at = items.map((x) => textOf(x).toLowerCase().indexOf(q));
  return [...items.filter((_, i) => at[i] === 0), ...items.filter((_, i) => at[i] > 0)];
}
