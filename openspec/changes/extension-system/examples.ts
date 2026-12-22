// DRAFT: extensions written against interfaces.ts, to check that the interfaces can be used. Not part of the build.
import { Plugin, type EventRef } from "obsidian";
import type { CustomRepeatRule, Occurrence, RepeatContext, RepeatRuleExtension, ShixuExtensions, TaskFieldExtension } from "./interfaces";

/** Calls `connect` now if Shixu is loaded, and each time it is loaded later (also after it was switched off and on) */
function withShixu(plugin: Plugin, connect: (shixu: ShixuExtensions) => void) {
  const app = plugin.app as unknown as {
    plugins: { plugins: Record<string, { extensions?: ShixuExtensions } | undefined> };
    workspace: { on(name: "shixu:extensions-ready", callback: (shixu: ShixuExtensions) => void): EventRef };
  };
  plugin.registerEvent(app.workspace.on("shixu:extensions-ready", connect));
  const loaded = app.plugins.plugins["shixu"]?.extensions;
  if (loaded) connect(loaded);
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** `every week on Monday` */
class WeeklyOn implements CustomRepeatRule {
  readonly kind = "custom";
  readonly provider = "my-plugin.weekly-on";
  readonly group = "week";
  constructor(readonly day: number) {}
  *occurrences({ after }: RepeatContext): Iterable<Occurrence> {
    const date = new Date(`${after}T00:00:00Z`);
    do date.setUTCDate(date.getUTCDate() + 1);
    while (date.getUTCDay() !== this.day);
    for (;;) {
      yield { date: date.toISOString().slice(0, 10) };
      date.setUTCDate(date.getUTCDate() + 7);
    }
  }
  describe() {
    return `Weekly on ${DAYS[this.day]}`;
  }
}

const weeklyOn: RepeatRuleExtension<WeeklyOn> = {
  id: "my-plugin.weekly-on",
  parse(text) {
    const day = DAYS.indexOf(/^every week on (\w+)$/i.exec(text.trim())?.[1].toLowerCase() ?? "");
    return day < 0 ? null : new WeeklyOn(day);
  },
  serialize: (rule) => `every week on ${DAYS[rule.day]}`,
  presets: () => [new WeeklyOn(1)],
};

/** `[effort::3]` */
const effort: TaskFieldExtension<number> = {
  id: "my-plugin.effort",
  name: "effort",
  label: "Effort",
  parse: (text) => (/^[1-5]$/.test(text) ? Number(text) : undefined),
  serialize: String,
};

export default class MyPlugin extends Plugin {
  onload() {
    withShixu(this, (shixu) => {
      const added = [
        shixu.register("repeat-rule", weeklyOn),
        shixu.register("task-field", effort),
        shixu.register("task-line", {
          id: "my-plugin.effort",
          placement: "after-title",
          render(task) {
            const value = task.fields["my-plugin.effort"];
            return typeof value === "number" ? { text: "●".repeat(value), tooltip: `Effort ${value}` } : null;
          },
        }),
        shixu.register("section", {
          id: "my-plugin.quick-wins",
          label: "Quick wins",
          icon: "zap",
          group: "planning",
          controls: ["search", "filters"],
          mount(el, context) {
            const update = () => context.renderTasks(el, context.tasks().filter((t) => t.fields["my-plugin.effort"] === 1));
            update();
            return { update, destroy: () => el.empty() };
          },
        }),
        shixu.register("task-action", {
          id: "my-plugin.today",
          label: "Do today",
          icon: "sun",
          async run(tasks) {
            const now = new Date();
            const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
            for (const task of tasks) await shixu.api.update(task, { date });
          },
        }),
      ];
      this.register(() => added.forEach((registration) => registration.unregister()));
    });
  }
}
