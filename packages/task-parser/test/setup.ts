import { beforeEach } from "vitest";
import { LEGACY_FIELD_NAMES } from "#task-parser/fieldNames";
import { setDayEmoji, setEditorUsesTabs, setEmojiShorthands, setFieldNames, setSubtaskIndent } from "#task-parser/format/options";
import { setQuickAddLanguages } from "#task-parser/quickAdd/quickAdd";

// The choices of how tasks are written are module state: reset them before every test
beforeEach(() => {
  setQuickAddLanguages(["zh"]);
  setFieldNames(LEGACY_FIELD_NAMES);
  setEmojiShorthands(false);
  setDayEmoji("📅");
  setSubtaskIndent("2-spaces");
  setEditorUsesTabs(() => true);
});
