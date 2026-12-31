// What the typing box shows for a text: read and written with the plugin's own code
import { allEmojis, ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setEmojiFields, setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { applyQuickFields, serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import { blankNode } from "@quiet-tasks/task-parser/model";
import { completedBox } from "@quiet-tasks/task-parser/statuses";
import { parseSmartInput, setQuickAddLanguages, type QuickAddLang } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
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
  chips: string[];
  /** The line in the Markdown file */
  line: string;
}

// @tg: implements:: [[decisions#Website as a package of the workspace]]
export function readQuickAdd(text: string, lang: Lang, chips: Texts["quickAdd"]["chips"], { input = "en" as QuickAddLang, done = false, emoji = true } = {}): QuickAddResult {
  setQuickAddLanguages([input]);
  // Dates keep their emojis either way, as in most vaults
  setEmojiFields({ ...allEmojis(true), important: emoji, urgent: emoji });
  const p = parseSmartInput(text);
  const task = { ...blankNode(), title: p.title, due: p.due, deadline: p.deadline, time: p.time, repeat: p.repeat, important: p.important, urgent: p.urgent, tags: p.tags };
  applyQuickFields(task, p);
  if (done) Object.assign(task, { status: completedBox(), completedAt: today() });

  const day = (date: string) => parseDate(date)!.toLocaleDateString(lang, { weekday: "short", month: "short", day: "numeric" });
  const out: string[] = [];
  const add = (label: string, value: string) => out.push(label.replace("{}", () => value));
  if (p.due) out.push(day(p.due));
  if (p.deadline) add(chips.deadline, day(p.deadline));
  if (p.time) out.push(p.time);
  if (p.repeat) add(chips.repeat, p.repeat);
  if (p.important) out.push(chips.important);
  if (p.urgent) out.push(chips.urgent);
  if (p.estimate) add(chips.estimate, formatDuration(p.estimate));
  for (const name of p.waiting) add(chips.waiting, name.replace(/^\[\[|\]\]$/g, ""));
  for (const tag of p.tags) out.push(`#${tag}`);
  return { title: p.title || chips.untitled, chips: out, line: serializeTask(task).trimEnd() };
}
