// How the types of task links look
import type { TaskLinkType } from "@quiet-tasks/task-parser/taskLinks";

export interface TaskLinkTypeInfo {
  icon: string;
  /** Translation key of the tooltip of the icon */
  label: "links.types.link" | "links.types.source";
}

/**
 * The types in the order their links are written and their row icons shown: `source` (the note a task was captured
 * from, see `src/features/capture/capture.ts`) before `link`
 */
// @tg: implements:: [[openspec:task-links#Link types]]
export const LINK_TYPES: Record<TaskLinkType, TaskLinkTypeInfo> = {
  source: { icon: "source-link", label: "links.types.source" },
  link: { icon: "link", label: "links.types.link" },
};
