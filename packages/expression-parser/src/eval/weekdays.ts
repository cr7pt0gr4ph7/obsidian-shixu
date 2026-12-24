// The names of weekdays. In a file without other imports, so that a settings page can use them without bundling the evaluator
/** Weekdays in ISO order: Monday is `dayOfWeek` 1 */
export const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export type Weekday = (typeof WEEKDAYS)[number];
