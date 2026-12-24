import { beforeEach } from "vitest";
import { LEGACY_FIELD_NAMES } from "#task-parser/fieldNames";
import { setDayEmoji, setEditorUsesTabs, setEmojiShorthands, setFieldNames, setInsertSpaceAfterDateEmoji, setSubtaskIndent } from "#task-parser/format/options";
import { setQuickAddLanguages } from "#task-parser/quickAdd/quickAdd";

// The choices of how tasks are written are module state: reset them before every test
beforeEach(() => {
  setQuickAddLanguages(["zh"]);
  setFieldNames(LEGACY_FIELD_NAMES);
  setEmojiShorthands(false);
  setDayEmoji("📅");
  setInsertSpaceAfterDateEmoji(true);
  setSubtaskIndent("2-spaces");
  setEditorUsesTabs(() => true);
});
