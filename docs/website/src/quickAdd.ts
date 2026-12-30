// What the typing box shows for a text: read and written with the plugin's own code
import { ENGLISH_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setEmojiShorthands, setFieldNames } from "@quiet-tasks/task-parser/format/options";
import { applyQuickFields, serializeTask } from "@quiet-tasks/task-parser/format/taskLine";
import { blankNode } from "@quiet-tasks/task-parser/model";
import { completedBox } from "@quiet-tasks/task-parser/statuses";
import { parseSmartInput, setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { formatDuration } from "@quiet-tasks/utilities/duration";
import { parseDate, today } from "@quiet-tasks/utilities/dates";
import type { Lang, Texts } from "./i18n";

setQuickAddLanguages(["en"]);
setFieldNames(ENGLISH_FIELD_NAMES);

export interface QuickAddResult {
  title: string;
  /** The date, the tags and so on, as they are shown under the title */
  chips: string[];
  /** The line in the Markdown file */
  line: string;
}

// @tg: implements:: [[decisions#Website as a package of the workspace]]
export function readQuickAdd(text: string, lang: Lang, chips: Texts["quickAdd"]["chips"], { done = false, emoji = true } = {}): QuickAddResult {
  setEmojiShorthands(emoji);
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
  for (const name of p.waiting) add(chips.waiting, name);
  for (const tag of p.tags) out.push(`#${tag}`);
  return { title: p.title || chips.untitled, chips: out, line: serializeTask(task).trimEnd() };
}
