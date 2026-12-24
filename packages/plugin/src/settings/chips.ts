// Settings "Date chips in "New task"" and "Date chips in the details": one toggle per date chip for each of the two dialogs
import type { SettingDefinition } from "obsidian";
import { tr } from "#obsidian-plugin/i18n";
import { DATE_CHIPS, dateChipLabel, toDateChips } from "#obsidian-plugin/dateChips";
import type QxPlugin from "#obsidian-plugin/main";

type ChipSetting = "newTaskDateChips" | "detailDateChips";

// @tg: implements:: [[openspec:settings#Date chip settings]]
export function dateChipDefinitions(plugin: QxPlugin): SettingDefinition[] {
  return [
    chipRow(plugin, "newTaskDateChips", tr("settings.newTaskDateChips"), tr("settings.newTaskDateChipsDesc")),
    chipRow(plugin, "detailDateChips", tr("settings.detailDateChips"), tr("settings.detailDateChipsDesc")),
  ];
}

function chipRow(plugin: QxPlugin, key: ChipSetting, name: string, desc: string): SettingDefinition {
  return {
    id: key,
    name,
    desc,
    render: (setting) => {
      setting.setClass("qx-date-chip-toggles");
      for (const chip of DATE_CHIPS) {
        const label = dateChipLabel(chip);
        // One element per chip, so that a line never ends between a label and its toggle
        const el = setting.controlEl.createSpan({ cls: "qx-toggle-pair" });
        el.createSpan({ cls: "qx-toggle-pair-label", text: label, attr: { "aria-hidden": "true" } });
        setting.addToggle((toggle) => {
          toggle
            .setValue(plugin.settings[key].includes(chip))
            .setTooltip(label)
            .onChange(async (on) => {
              const others = plugin.settings[key].filter((c) => c !== chip);
              plugin.settings[key] = toDateChips(on ? [...others, chip] : others, []);
              await plugin.saveSettings();
              // Open details follow at once
              plugin.store.trigger("update");
            });
          el.appendChild(toggle.toggleEl);
        });
      }
    },
  };
}
