// The functions an expression can call: their names and parameters. `eval/functions.ts` has what they do

/** The parameters of each function; a name in square brackets is optional */
export const FUNCTION_PARAMETERS = {
  round: ["value", "[precision]"],
  floor: ["value", "[precision]"],
  ceil: ["value", "[precision]"],
  startofweek: ["date"],
  endofweek: ["date"],
  startofmonth: ["date"],
  endofmonth: ["date"],
  startofyear: ["date"],
  endofyear: ["date"],
} as const satisfies Record<string, readonly string[]>;

export type FunctionName = keyof typeof FUNCTION_PARAMETERS;

export const FUNCTION_NAMES = Object.keys(FUNCTION_PARAMETERS) as FunctionName[];

/** How a function is called, for messages: `round(value, [precision])` */
export function functionUsage(name: FunctionName): string {
  return `${name}(${FUNCTION_PARAMETERS[name].join(", ")})`;
}
