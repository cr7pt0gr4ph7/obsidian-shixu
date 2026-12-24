// The keywords of a quick-add language as text for the settings
import { tr } from "@quiet-tasks/i18n";
import { quickAddHelp, type QuickAddLang } from "@quiet-tasks/task-parser/quickAdd/quickAdd";

/** Settings description for a quick-add language, generated from the built-in keyword table so it matches the keywords actually recognized */
// @tg: implements:: [[openspec:quick-add-parsing#Keyword help in the settings]]
export function quickAddLanguageDesc(l: QuickAddLang): DocumentFragment {
  const sep = tr("common.listSeparator");
  return createFragment((frag) => {
    for (const { group, words, examples } of quickAddHelp(l)) {
      const items = words.join(sep) + (examples.length ? tr("settings.quickAddExampleSuffix", { examples: examples.join(sep) }) : "");
      frag.createDiv({ text: tr("settings.quickAddLine", { label: tr(`settings.quickAddGroup.${group}`), items }) });
    }
  });
}
