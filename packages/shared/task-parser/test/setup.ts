import { beforeEach } from "vitest";
import { FIELDS } from "./emojiFields";
import { LEGACY_FIELD_NAMES } from "#task-parser/fieldNames";
import { setDayEmoji, setEditorUsesTabs, setEmojiFields, setFieldNames, setInsertSpaceAfterDateEmoji, setSubtaskIndent } from "#task-parser/format/options";
import { setQuickAddLanguages } from "#task-parser/quickAdd/quickAdd";

// The choices of how tasks are written are module state: reset them before every test
beforeEach(() => {
  setQuickAddLanguages(["zh"]);
  setFieldNames(LEGACY_FIELD_NAMES);
  setEmojiFields(FIELDS);
  setDayEmoji("📅");
  setInsertSpaceAfterDateEmoji(true);
  setSubtaskIndent("2-spaces");
  setEditorUsesTabs(() => true);
});
