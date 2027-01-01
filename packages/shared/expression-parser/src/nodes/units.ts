// The units of durations and how they are written

export type DurationUnit = "year" | "month" | "week" | "day" | "hour" | "minute" | "second";

/** The spellings of a unit besides its name and the plural of it. Only `M` and `m` differ by their case */
const SHORT_UNITS: Record<DurationUnit, readonly string[]> = {
  year: ["y", "Y"],
  month: ["M", "mo"],
  week: ["w", "W"],
  day: ["d", "D"],
  hour: ["h", "H"],
  minute: ["m", "min"],
  second: ["s", "S", "sec"],
};

const UNITS = new Map<string, DurationUnit>(
  (Object.entries(SHORT_UNITS) as [DurationUnit, readonly string[]][]).flatMap(([unit, short]) => [unit, `${unit}s`, ...short].map((s) => [s, unit] as const)),
);

/** The unit written as `text`: one letter exactly as listed, a longer spelling in any case */
export function parseUnit(text: string): DurationUnit | null {
  return UNITS.get(text.length > 1 ? text.toLowerCase() : text) ?? null;
}
