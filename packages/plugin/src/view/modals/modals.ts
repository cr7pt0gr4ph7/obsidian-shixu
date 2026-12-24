// Unified modal components v5.4: polished Shiguangxu-style "New task" modal (auto-growing note box + light-tinted attribute groups + multi-day start/end dates + quadrant pills + create-and-complete), text input, delete confirmation, list appearance picker
import { parseDate } from "@quiet-tasks/utilities/dates";
import { tr } from "@quiet-tasks/i18n";

export const colorName = (c: string): string => (c.startsWith("#") ? c : tr(`color.${c}`, { defaultValue: c }));
