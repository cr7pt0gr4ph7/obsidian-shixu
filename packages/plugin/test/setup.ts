import { beforeEach } from "vitest";
import { FIELDS } from "./emojiFields";
import { setQuickAddLanguages } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
import { setIcon } from "obsidian";
import { setIconRenderer } from "@quiet-tasks/ui-controls/attach";
import { setLang } from "@quiet-tasks/i18n";
import { LEGACY_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setDayEmoji, setEditorUsesTabs, setEmojiFields, setFieldNames, setInsertSpaceAfterDateEmoji, setSubtaskIndent } from "@quiet-tasks/task-parser/format/options";
import { setStableSuggestPopups } from "@quiet-tasks/ui-obsidian/suggest/placement";
import { HOST_FEATURES, setHostFeatures } from "#obsidian-plugin/hostFeatures";
import { defaultTaskStatuses, setTaskStatuses } from "#obsidian-plugin/statuses";

// The source modules keep their configuration in module-level state.
// Reset it before every test so that tests do not depend on each other's order.
beforeEach(() => {
  setLang("zh");
  setQuickAddLanguages(["zh"]);
  setFieldNames(LEGACY_FIELD_NAMES);
  setTaskStatuses(defaultTaskStatuses());
  setEmojiFields(FIELDS);
  setDayEmoji("📅");
  setInsertSpaceAfterDateEmoji(true);
  // The expected Markdown indents subtasks by two spaces
  setSubtaskIndent("2-spaces");
  setEditorUsesTabs(() => true);
  setStableSuggestPopups("on");
  // As the plugin does when it loads; component tests mount without it
  setIconRenderer(setIcon);
  // Obsidian supports everything
  setHostFeatures(HOST_FEATURES);
});

// Tests in jsdom (test/ui, test/view): give the elements Obsidian's DOM helpers (installs only once)
if (typeof document !== "undefined") {
  const { installDom } = await import("./ui/dom");
  installDom();
}
