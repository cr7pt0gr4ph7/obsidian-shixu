import { beforeEach } from "vitest";
import { LEGACY_FIELD_NAMES } from "@quiet-tasks/task-parser/fieldNames";
import { setFieldNames } from "@quiet-tasks/task-parser/format/options";

// The field names are module state: reset them before every test
beforeEach(() => setFieldNames(LEGACY_FIELD_NAMES));
