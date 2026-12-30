// Settings "Date chips in "New task"" and "Date chips in the task details": a page for each of the two dialogs, with one
// toggle per date chip
import type { SettingDefinition, SettingDefinitionPage } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { DATE_CHIPS, type DateChip, dateChipLabel, toDateChips } from "#obsidian-plugin/dateChips";
import type QxPlugin from "#obsidian-plugin/main";
import { groupDescription } from "./compat";

type ChipSetting = "newTaskDateChips" | "detailDateChips";

/** The links to both pages, each with the names of the chips turned on */
// @tg: implements:: [[openspec:settings#Date chip settings]]
export function dateChipPages(plugin: QxPlugin): SettingDefinitionPage[] {
  return [
    chipPage(plugin, "newTaskDateChips", tr("settings.newTaskDateChips"), tr("settings.newTaskDateChipsDesc")),
    chipPage(plugin, "detailDateChips", tr("settings.detailDateChips"), tr("settings.detailDateChipsDesc")),
  ];
}

function chipPage(plugin: QxPlugin, key: ChipSetting, name: string, desc: string): SettingDefinitionPage {
  return {
    type: "page",
    id: key,
    name,
    desc,
    displayValue: () => plugin.settings[key].map(dateChipLabel).join(tr("common.listSeparator")) || tr("settings.noneChosen"),
    items: [{ type: "group", items: [groupDescription(desc), ...DATE_CHIPS.map((chip) => chipToggle(plugin, key, chip))] }],
  };
}

function chipToggle(plugin: QxPlugin, key: ChipSetting, chip: DateChip): SettingDefinition {
  return {
    id: chip,
    name: dateChipLabel(chip),
    render: (setting) =>
      void setting.addToggle((toggle) =>
        toggle.setValue(plugin.settings[key].includes(chip)).onChange(async (on) => {
          const others = plugin.settings[key].filter((c) => c !== chip);
          plugin.settings[key] = toDateChips(on ? [...others, chip] : others, []);
          await plugin.saveSettings();
          // Open details follow at once
          plugin.store.trigger("update");
        })
      ),
  };
}
