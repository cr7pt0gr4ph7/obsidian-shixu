// What the typing box shows for a text: read and written with the plugin's own code
import { allEmojis, ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setEmojiFields, setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { applyQuickFields, serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import { blankNode } from "@quiet-tasks/task-parser/model";
import { completedBox } from "@quiet-tasks/task-parser/statuses";
import { blockerPart, linkPart, tagPart, type PartsOff, type QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
import { parseSmartInput, setQuickAddLanguages, type QuickAddLang } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { parseTitleEdit } from "@quiet-tasks/task-parser/quickAdd/titleEdit";
import { formatDuration } from "@quiet-tasks/utilities/duration";
import { parseDate, today } from "@quiet-tasks/utilities/dates";
import type { Lang, Texts } from "./i18n";

setFieldNames(ENGLISH_FIELD_NAMES);

/** The languages quick add reads. They don't depend on the language of the page, so their texts are not in `i18n` */
export const LANGUAGES: { id: QuickAddLang; name: string; start: string; examples: string[] }[] = [
  {
    id: "en",
    name: "English",
    start: "Call Anna tomorrow 3pm #phone",
    examples: ["Submit tax form due friday est 2h", "Water plants every 3 days", "Review poster waiting for Mara important"],
  },
  {
    id: "de",
    name: "Deutsch",
    start: "Anna anrufen morgen 15 Uhr #telefon",
    // In German, only linked names count as people: every noun has a capital letter
    examples: ["Steuererklärung abgeben bis Freitag dauert 2 Std", "Pflanzen gießen alle 3 Tage", "Plakat prüfen warten auf [[Mara]] wichtig"],
  },
  {
    id: "zh",
    name: "中文",
    start: "明天下午3点给安娜打电话 #电话",
    examples: ["提交报税表 周五前 预计2小时", "浇花 每3天", "审阅海报 等待 小美 重要"],
  },
];

export interface QuickAddResult {
  title: string;
  /** The date, the tags and so on, as they are shown under the title */
  chips: { part: QuickAddPart; text: string }[];
  /** The line in the Markdown file */
  line: string;
}

interface QuickAddOptions {
  /** The languages that are read */
  input?: QuickAddLang[];
  /** The title before, for a title that is edited */
  from?: string;
  /** Parts that are switched off: their chips stay, and their words go into the title */
  off?: PartsOff;
  done?: boolean;
  emoji?: boolean;
}

// @tg: implements:: [[decisions#Website as a package of the workspace]]
export function readQuickAdd(text: string, lang: Lang, chips: Texts["quickAdd"]["chips"], { input = ["en"], from, off, done = false, emoji = true }: QuickAddOptions = {}): QuickAddResult {
  setQuickAddLanguages(input);
  // Dates keep their emojis either way, as in most vaults
  setEmojiFields({ ...allEmojis(true), important: emoji, urgent: emoji });
  const read = (off?: PartsOff) => (from === undefined ? parseSmartInput(text, today(), off) : parseTitleEdit(from, text, today(), off));
  const p = read(off);
  const task = { ...blankNode(), title: p.title, due: p.due, deadline: p.deadline, time: p.time, repeat: p.repeat, important: p.important, urgent: p.urgent, tags: p.tags };
  applyQuickFields(task, p);
  if (done) Object.assign(task, { status: completedBox(), completedAt: today() });

  const all = off?.size ? read() : p;
  const day = (date: string) => parseDate(date)!.toLocaleDateString(lang, { weekday: "short", month: "short", day: "numeric" });
  const out: QuickAddResult["chips"] = [];
  const add = (part: QuickAddPart, value: string, label = "{}") => out.push({ part, text: label.replace("{}", () => value) });
  if (all.due) add("due", day(all.due));
  if (all.deadline) add("deadline", day(all.deadline), chips.deadline);
  if (all.time) add("time", all.time);
  if (all.repeat) add("repeat", all.repeat, chips.repeat);
  if (all.important || all.urgent) add("priority", all.important && all.urgent ? chips.both : all.important ? chips.important : chips.urgent);
  if (all.estimate) add("estimate", formatDuration(all.estimate), chips.estimate);
  if (all.waiting.length) add("waiting", all.waiting.map(plainName).join(", "), chips.waiting);
  for (const task of all.blockedBy) add(blockerPart(task), plainName(task), chips.blocked);
  for (const { target } of all.links) add(linkPart(target), plainName(target), chips.link);
  for (const tag of all.tags) add(tagPart(tag), `#${tag}`);
  return { title: p.title || chips.untitled, chips: out, line: serializeTask(task).trimEnd() };
}

/** `[[Note]]` or a web address as text to read */
const plainName = (link: string) => link.replace(/^\[\[|\]\]$/g, "").replace(/^https?:\/\/(www\.)?/, "");
