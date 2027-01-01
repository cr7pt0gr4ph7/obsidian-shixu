import { beforeEach } from "vitest";
import { setLang } from "@quiet-tasks/i18n";
import { LEGACY_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";

// The source modules keep their configuration in module-level state: reset it before every test
beforeEach(() => {
  setLang("zh");
  setFieldNames(LEGACY_FIELD_NAMES);
});
