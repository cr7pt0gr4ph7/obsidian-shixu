// Quick add: the estimate, the people a task waits for, its blockers and its links, written with keywords
// (`est 2h`, `waiting for Alice`, `blocked by [[…]]`, `link: [[…]]`) or as in a task line (`[estimate::2h]`, `⛔[[…]]`)
import { LINK_MASK } from "#task-parser/text/links";
import { type TaskLink } from "#task-parser/taskLinks";
import { wikilinkInner } from "#task-parser/format/options";
import { blockerPart, linkPart, type OnCut, type QuickAddPart } from "./parts";
import type { QuickAddLang } from "./quickAddLangs";

/** What quick add recognizes besides dates, priority and tags; the same values as the fields of a task */
export interface QuickFields {
  /** Minutes, 0 for none */
  estimate: number;
  /** Wikilinks and plain names */
  waiting: string[];
  since: string | null;
  /** Links without brackets; one without a block id names a task by its title */
  blockedBy: string[];
  links: { type: TaskLink["type"]; target: string }[];
}

export const noFields = (): QuickFields => ({ estimate: 0, waiting: [], since: null, blockedBy: [], links: [] });

interface FieldWords {
  /** In front of a duration */
  estimate: string[];
  /** In front of people */
  waiting: string[];
  /** In front of wikilinks */
  blockedBy: string[];
  /** In front of links, always with a colon */
  link: string[];
  hours: string;
  minutes: string;
  /** Plain names of people (one source without groups) */
  name: string;
  /** Words that look like a name but name a thing; a plain value with one of them stays in the title */
  notName?: RegExp;
  examples: { estimate: string[]; waiting: string[]; blockedBy: string[]; links: string[] };
}

/** One or more words with a capital first letter */
const CAPITALIZED = "[\\p{Lu}\\p{Lo}][\\p{L}\\p{M}\\p{N}'’.-]*(?:\\s+[\\p{Lu}\\p{Lo}][\\p{L}\\p{M}\\p{N}'’.-]*)*";

/**
 * What one waits for in German besides people, in lower case. As endings they cover compounds too (`Kundenantwort`,
 * `Baugenehmigung`), so a word that ends a name does not belong here: `mail` would take "Ismail".
 */
const GERMAN_THING_ENDINGS = [
  "antwort", "meldung", "nachricht", "reaktion", "feedback", "bescheid", "rückruf", "anruf", "e-mail", "email",
  "freigabe", "zusage", "absage", "bestätigung", "genehmigung", "zustimmung", "entscheidung", "unterschrift", "prüfung", "abnahme", "klärung",
  "lieferung", "sendung", "bestellung", "paket", "ersatzteil", "material", "reparatur",
  "rechnung", "zahlung", "überweisung", "erstattung", "gutschrift", "angebot", "vertrag", "verträge",
  "ergebnis", "unterlage", "dokument", "daten", "information", "termin", "einladung", "zugang", "zugriff",
  "update", "review", "release", "ticket",
];
/** The same, but only as whole words */
const GERMAN_THINGS = ["mail", "info", "rückgabe", "übergabe", "abgabe", "start", "ende", "beginn"];
const GERMAN_NOT_NAME = new RegExp(`^(?:.*(?:${GERMAN_THING_ENDINGS.join("|")})|${GERMAN_THINGS.join("|")})(?:e?n|s?e|s)?[.'’-]*$`, "iu");

const WORDS: Record<QuickAddLang, FieldWords> = {
  zh: {
    estimate: ["预计", "预估"],
    waiting: ["等待"],
    blockedBy: ["受阻于"],
    link: ["链接"],
    hours: "个?小时|h",
    minutes: "分钟|分|m",
    name: "[^\\s,，、:：[\\]{}]+",
    examples: { estimate: ["预计2小时", "预估30分钟"], waiting: ["等待 张三", "等待[[张三]]"], blockedBy: ["受阻于[[事项]]"], links: ["链接：[[笔记]]"] },
  },
  en: {
    estimate: ["estimate", "est", "takes"],
    waiting: ["waiting for", "waiting on"],
    blockedBy: ["blocked by"],
    link: ["link"],
    hours: "hours?|hrs?|h",
    minutes: "minutes?|mins?|m",
    name: CAPITALIZED,
    examples: { estimate: ["est 2h", "takes 30 min", "estimate 1h30m"], waiting: ["waiting for Alice", "waiting on [[Bob]]"], blockedBy: ["blocked by [[Task]]"], links: ["link: [[Note]]"] },
  },
  de: {
    estimate: ["dauert", "dauer", "schätzung", "schaetzung"],
    waiting: ["warten auf", "warte auf", "wartet auf"],
    blockedBy: ["blockiert durch", "blockiert von"],
    link: ["link"],
    hours: "stunden?|std\\.?|h",
    minutes: "minuten?|min\\.?|m",
    // Every German noun has a capital letter, so the common ones that are no people are left out
    name: CAPITALIZED,
    notName: GERMAN_NOT_NAME,
    examples: { estimate: ["dauert 2 std", "dauer 30 min"], waiting: ["warten auf Anna", "wartet auf [[Ben]]"], blockedBy: ["blockiert durch [[Aufgabe]]"], links: ["link: [[Notiz]]"] },
  },
};

/** Examples of the forms a language recognizes, for its keyword help in the settings */
export const quickFieldExamples = (l: QuickAddLang) => WORDS[l].examples;

const SEP = "\\s*[,，、]\\s*";
const NUM = "\\d+(?:[.,]\\d+)?";
const CJK = /[㐀-鿿]$/;

/** The keywords with what may stand between them and their value: a space, a colon, or nothing after a Chinese character */
const keyword = (words: string[], colon = false) =>
  `(?:${words
    .map((w) => w.replace(/ /g, "\\s+") + (colon ? "\\s*[:：]\\s*" : CJK.test(w) ? "\\s*[:：]?\\s*" : "(?:\\s*[:：]\\s*|\\s+)"))
    .join("|")})`;

const cut = (text: string, m: RegExpExecArray) => `${text.slice(0, m.index)} ${text.slice(m.index + m[0].length)}`.replace(/\s+/g, " ").trim();

/**
 * The first estimate in the text: a keyword directly followed by a duration with a unit (`est 2h`, `takes 1 hour`,
 * `预计2小时`, `预计1个半小时`) or `1:30`, and the text without both. A number alone stays in the title.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
export function takeEstimate(text: string, langs: readonly QuickAddLang[], onCut?: OnCut): { minutes: number; rest: string } {
  const without = (m: RegExpExecArray) => {
    onCut?.(text, m.index, m[0].length, ["estimate"]);
    return cut(text, m);
  };
  const num = (s: string | undefined) => (s ? Number(s.replace(",", ".")) : 0);
  for (const l of langs) {
    const w = WORDS[l];
    const kw = keyword(w.estimate);
    if (l === "zh") {
      const half = new RegExp(`(?:^|\\s)${kw}(\\d+)?\\s*个?半个?小时(?=\\s|$)`, "iu").exec(text);
      if (half) return { minutes: num(half[1]) * 60 + 30, rest: without(half) };
    }
    const re = new RegExp(`(?:^|\\s)${kw}(?:(\\d+):([0-5]\\d)|(?=\\d)(?:(${NUM})\\s*(?:${w.hours}))?\\s*(?:(${NUM})\\s*(?:${w.minutes}))?)(?=\\s|$)`, "iu");
    const m = re.exec(text);
    const minutes = m ? Math.round((num(m[1]) + num(m[3])) * 60 + num(m[2]) + num(m[4])) : 0;
    if (m && minutes > 0) return { minutes, rest: without(m) };
  }
  return { minutes: 0, rest: text };
}

/**
 * Take people, blockers and links that follow their keyword out of the masked text (see `maskLinks`), and the links
 * among them out of `links`, so that the others still go back to their places. A plain name counts only at the end of
 * the text, so `Waiting for Bob to reply` stays a title. `unmaskFields` puts the inline fields hidden in the text back,
 * whose links are in `links` too.
 */
// @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
// @tg: implements:: [[decisions#Quick-add fields by keyword or written form]]
export function takeLinkedFields(text: string, links: string[], langs: readonly QuickAddLang[], into: QuickFields, unmaskFields: (s: string) => string, onCut?: OnCut): string {
  let rest = text;
  /** Take every match of `re` whose links `accept` allows; `use` gets the value after the keyword with the links put back */
  const take = (re: RegExp, accept: (link: string) => boolean, use: (values: string[]) => QuickAddPart[]) => {
    let from = 0;
    for (;;) {
      re.lastIndex = from;
      const m = re.exec(rest);
      if (!m) return;
      const first = unmaskFields(rest.slice(0, m.index)).split(LINK_MASK).length - 1;
      const count = m[0].split(LINK_MASK).length - 1;
      const own = links.slice(first, first + count);
      if (!own.every(accept)) {
        from = m.index + m[0].length;
        continue;
      }
      let i = 0;
      const parts = use(m[1].split(/[,，、]/).map((v) => v.trim().replaceAll(LINK_MASK, () => own[i++])).filter(Boolean));
      links.splice(first, count);
      onCut?.(rest, m.index, m[0].length, parts);
      rest = cut(rest, m);
      from = 0;
    }
  };
  const isWikilink = (l: string) => wikilinkInner(l) !== null;
  const isTaskLink = (l: string) => isWikilink(l) || /^(?:https?:|\[[^[\]]*\]\((?:https?|mid):)/i.test(l);
  const add = <T>(to: T[], values: T[]) => to.push(...values.filter((v) => !to.includes(v)));
  const linkList = `(${LINK_MASK}(?:${SEP}${LINK_MASK})*)(?=\\s|$)`;
  for (const l of langs) {
    const w = WORDS[l];
    const before = (words: string[], colon = false) => `(?:^|\\s)${keyword(words, colon)}`;
    take(new RegExp(before(w.blockedBy) + linkList, "giu"), isWikilink, (v) => {
      const inner = v.map((x) => wikilinkInner(x)!);
      add(into.blockedBy, inner);
      return inner.map(blockerPart);
    });
    take(new RegExp(before(w.link, true) + linkList, "giu"), isTaskLink, (v) => {
      for (const target of v) if (!into.links.some((x) => x.target === target)) into.links.push({ type: "link", target });
      return v.map(linkPart);
    });
    take(new RegExp(before(w.waiting) + linkList, "giu"), isWikilink, (v) => {
      add(into.waiting, v);
      return ["waiting"];
    });
  }
  // Names: the keyword in any case, the names with the case they need, up to the end
  for (const l of langs) {
    const { name, notName, waiting } = WORDS[l];
    const kw = new RegExp(`(?:^|\\s)${keyword(waiting)}`, "giu");
    const people = new RegExp(`^((?:${name}|${LINK_MASK})(?:${SEP}(?:${name}|${LINK_MASK}))*)$`, "u");
    for (const m of rest.matchAll(kw)) {
      const value = rest.slice(m.index + m[0].length);
      // Chinese needs a space or a colon before a name: `等待中` is a word of its own
      if (!people.test(value) || (l === "zh" && !/[\s:：]$/.test(m[0]))) continue;
      if (notName && value.normalize("NFC").split(/[\s,，、]+/).some((word) => notName.test(word))) continue;
      const count = value.split(LINK_MASK).length - 1;
      const own = count ? links.slice(-count) : [];
      if (!own.every(isWikilink)) continue;
      let i = 0;
      add(into.waiting, value.split(/[,，、]/).map((v) => v.trim().replaceAll(LINK_MASK, () => own[i++])));
      links.splice(links.length - count, count);
      onCut?.(rest, m.index, rest.length - m.index, ["waiting"]);
      rest = rest.slice(0, m.index).trim();
      break;
    }
  }
  return rest;
}
