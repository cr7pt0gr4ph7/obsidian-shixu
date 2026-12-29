<script lang="ts">
  // Live preview of what quick-add parsing recognizes in a task title (date, time, repeat, priority, tags, estimate,
  // people, blockers, links);
  // hidden until the text contains something recognizable
  import { tr } from "@quiet-tasks/i18n";
  import { humanDate, humanRepeat } from "@quiet-tasks/task-views/dateLabels";
  import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
  import { parseTitleEdit } from "@quiet-tasks/task-parser/quickAdd/titleEdit";
  import { formatDuration } from "@quiet-tasks/utilities/duration";
  import { describeLink } from "@quiet-tasks/task-parser/text/links";
  import { parseLink } from "@quiet-tasks/task-store/blockers/dependencies";
  import type { TaskStore } from "#obsidian-plugin/store";
  import { EMOJI_BLOCKED_BY, EMOJI_DEADLINE, EMOJI_LINK, getDayEmoji } from "@quiet-tasks/task-parser/format/options";

  // @tg: implements:: [[openspec:quick-add-parsing#Live preview]]
  // @tg: implements:: [[openspec:quick-add-parsing#Deadlines]]
  // @tg: implements:: [[openspec:quick-add-parsing#Estimate, people, blockers and links]]
  // @tg: implements:: [[openspec:quick-add-parsing#Blockers by title]]
  // @tg: implements:: [[openspec:quick-add-parsing#Editing a title]]
  let {
    text,
    store,
    list,
    edited,
  }: {
    text: string;
    store: TaskStore;
    /** The list the task will go to */
    list: string | null;
    /** The task whose title is edited, with the title the field started with */
    edited?: { id: string; from: string };
  } = $props();

  /** The title of the task a blocker names, or the link with "Not found" */
  function blockerText(link: string): string {
    const { block, alias, text: target } = parseLink(link);
    if (block) return alias ?? target;
    return store.blockerByTitle(link, list, edited?.id, edited && store.find(edited.id)?.task)?.task.title ?? `${target} (${tr("view.notFound")})`;
  }

  const chips = $derived.by(() => {
    const v = text.trim();
    if (!v || v === edited?.from) return [];
    const p = edited ? parseTitleEdit(edited.from, v) : parseSmartInput(v);
    const out: { text: string; cls: string }[] = [];
    if (p.due) out.push({ text: `${getDayEmoji()} ${humanDate(p.due)}`, cls: "qx-chip-date" });
    if (p.deadline) out.push({ text: `${EMOJI_DEADLINE} ${humanDate(p.deadline)}`, cls: "qx-chip-deadline" });
    if (p.time) out.push({ text: `⏰ ${p.time}`, cls: "qx-chip-time" });
    if (p.repeat) out.push({ text: `🔁 ${humanRepeat(p.repeat)}`, cls: "qx-chip-repeat" });
    if (p.important && p.urgent) out.push({ text: tr("common.importantUrgent"), cls: "qx-chip-q1" });
    else if (p.important) out.push({ text: tr("common.important"), cls: "qx-chip-q2" });
    else if (p.urgent) out.push({ text: tr("common.urgent"), cls: "qx-chip-q3" });
    for (const tag of p.tags) out.push({ text: `#${tag}`, cls: "qx-chip-tag" });
    if (p.estimate) out.push({ text: tr("view.previewEstimate", { time: formatDuration(p.estimate) }), cls: "qx-chip-estimate" });
    if (p.waiting.length) out.push({ text: tr("view.previewWaiting", { names: p.waiting.map((w) => (w.startsWith("[[") ? describeLink(w).label : w)).join(tr("common.listSeparator")) }), cls: "qx-chip-waiting" });
    for (const b of p.blockedBy) out.push({ text: `${EMOJI_BLOCKED_BY} ${blockerText(b)}`, cls: "qx-chip-blocker" });
    for (const l of p.links) out.push({ text: `${EMOJI_LINK} ${describeLink(l.target).label}`, cls: "qx-chip-link" });
    return out;
  });
</script>

<div class="qx-smart-preview" class:qx-hidden={!chips.length}>
  {#each chips as c (c.cls + c.text)}<span class="qx-smart-chip {c.cls}">{c.text}</span>{/each}
</div>
