<script lang="ts">
  // Live preview of what quick-add parsing recognizes in a task title (date, time, repeat, priority, tags);
  // hidden until the text contains something recognizable
  import { tr } from "../../i18n";
  import { humanDate, humanRepeat } from "../../parser/dates";
  import { parseSmartInput } from "../../parser/quickAdd";
  import { EMOJI_DEADLINE, getDayEmoji } from "../../store";

  // @tg: implements:: [[openspec:quick-add-parsing#Live preview]]
  // @tg: implements:: [[openspec:quick-add-parsing#Deadlines]]
  let { text }: { text: string } = $props();

  const chips = $derived.by(() => {
    const v = text.trim();
    if (!v) return [];
    const p = parseSmartInput(v);
    const out: { text: string; cls: string }[] = [];
    if (p.due) out.push({ text: `${getDayEmoji()} ${humanDate(p.due)}`, cls: "qx-chip-date" });
    if (p.deadline) out.push({ text: `${EMOJI_DEADLINE} ${humanDate(p.deadline)}`, cls: "qx-chip-deadline" });
    if (p.time) out.push({ text: `⏰ ${p.time}`, cls: "qx-chip-time" });
    if (p.repeat) out.push({ text: `🔁 ${humanRepeat(p.repeat)}`, cls: "qx-chip-repeat" });
    if (p.important && p.urgent) out.push({ text: tr("common.importantUrgent"), cls: "qx-chip-q1" });
    else if (p.important) out.push({ text: tr("common.important"), cls: "qx-chip-q2" });
    else if (p.urgent) out.push({ text: tr("common.urgent"), cls: "qx-chip-q3" });
    for (const tag of p.tags) out.push({ text: `#${tag}`, cls: "qx-chip-tag" });
    return out;
  });
</script>

<div class="qx-smart-preview" class:qx-hidden={!chips.length}>
  {#each chips as c (c.cls + c.text)}<span class="qx-smart-chip {c.cls}">{c.text}</span>{/each}
</div>
