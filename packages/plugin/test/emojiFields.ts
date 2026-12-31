import { allEmojis } from "@quiet-tasks/task-parser/fieldNames";

/** Every field written as its emoji, and dates as emojis but flags, goals, blockers and links as `[name::value]` */
export const EMOJIS = allEmojis(true);
export const FIELDS = { ...EMOJIS, important: false, urgent: false, shelved: false, goal: false, blockedBy: false, source: false, link: false };
