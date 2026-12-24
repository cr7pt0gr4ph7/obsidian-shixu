// The labels of statuses and status types, in the interface's language
import { tr } from "@quiet-tasks/i18n";
import { BUILTIN_STATUS_IDS, statusOfBox, type StatusType, type TaskStatus, type TaskStatusDef } from "@quiet-tasks/task-parser/statuses";

/** The label of a status: the one the user typed, or the translated name of a built-in status */
export function statusLabel(s: TaskStatusDef | undefined): string {
  if (!s) return tr("statuses.unknown");
  if (s.label) return s.label;
  return (BUILTIN_STATUS_IDS as readonly string[]).includes(s.id) ? tr(`statuses.label.${s.id as (typeof BUILTIN_STATUS_IDS)[number]}`) : s.id;
}

/** The label of a task's box: its status's label, or "Unknown" */
export function boxLabel(box: TaskStatus): string {
  return statusLabel(statusOfBox(box));
}

export function statusTypeLabel(type: StatusType): string {
  return tr(`statuses.type.${type}`);
}
