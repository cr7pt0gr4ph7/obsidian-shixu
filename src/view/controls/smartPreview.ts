import { tr } from "src/i18n";
import { humanDate, humanRepeat } from "src/parser/dates";
import { parseSmartInput } from "src/parser/quickAdd";
import { getDayEmoji } from "src/store";

export class SmartPreview {
  /** Render the live smart-parse preview tags (only appear once the user has typed recognizable keywords) */
  static render(container: HTMLElement, raw: string) {
    container.empty();
    const v = raw.trim();
    if (!v) {
      container.addClass("sx-hidden");
      return;
    }
    const p = parseSmartInput(v);
    const chips: { text: string; cls: string; }[] = [];
    if (p.due) chips.push({ text: `${getDayEmoji()} ${humanDate(p.due)}`, cls: "sx-chip-date" });
    if (p.time) chips.push({ text: `⏰ ${p.time}`, cls: "sx-chip-time" });
    if (p.repeat) chips.push({ text: `🔁 ${humanRepeat(p.repeat)}`, cls: "sx-chip-repeat" });
    if (p.important && p.urgent) chips.push({ text: tr("common.importantUrgent"), cls: "sx-chip-q1" });
    else if (p.important) chips.push({ text: tr("common.important"), cls: "sx-chip-q2" });
    else if (p.urgent) chips.push({ text: tr("common.urgent"), cls: "sx-chip-q3" });
    for (const tag of p.tags) chips.push({ text: `#${tag}`, cls: "sx-chip-tag" });

    if (!chips.length) {
      container.addClass("sx-hidden");
      return;
    }
    container.removeClass("sx-hidden");
    for (const c of chips) {
      container.createSpan("sx-smart-chip " + c.cls).setText(c.text);
    }
  }
}
