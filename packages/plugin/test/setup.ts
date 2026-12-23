import { beforeEach } from "vitest";
import { setQuickAddLanguages } from "../src/parser/quickAdd";
import { setLang } from "../src/i18n";
import { LEGACY_FIELD_NAMES } from "../src/settings";
import { setDayEmoji, setEditorUsesTabs, setEmojiShorthands, setFieldNames, setInsertSpaceAfterDateEmoji, setSubtaskIndent } from "../src/tasks/format/options";
import { setStableSuggestPopups } from "../src/view/suggest/placement";

// The source modules keep their configuration in module-level state.
// Reset it before every test so that tests do not depend on each other's order.
beforeEach(() => {
  setLang("zh");
  setQuickAddLanguages(["zh"]);
  setFieldNames(LEGACY_FIELD_NAMES);
  setEmojiShorthands(false);
  setDayEmoji("📅");
  setInsertSpaceAfterDateEmoji(true);
  // The expected Markdown indents subtasks by two spaces
  setSubtaskIndent("2-spaces");
  setEditorUsesTabs(() => true);
  setStableSuggestPopups("on");
});

// Tests in jsdom (test/ui, test/view): give the elements Obsidian's DOM helpers (installs only once)
if (typeof document !== "undefined") {
  const { installDom } = await import("./ui/dom");
  installDom();
}
