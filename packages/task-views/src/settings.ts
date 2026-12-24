// The settings the task views read. The plugin's settings extend them.
import type { ContextSettings } from "./contexts";
import type { SortMode } from "./order";

export interface TaskViewSettings extends ContextSettings {
  sortMode: SortMode;
  /** Tag (without `#`) that makes a dated top-level task a day-off task; `""` for none */
  dayOffTag: string;
  /** Weekdays (0 = Sunday … 6 = Saturday, as `Date#getDay`) that neither end the streak nor are needed for it */
  restDays: number[];
  /** One further day without a completion per week (Monday to Sunday) does not end the streak */
  allowMissedDay: boolean;
  /** Number of top-level tasks to complete each day (1 to 10); 0 for no daily goal */
  dailyGoal: number;
}
