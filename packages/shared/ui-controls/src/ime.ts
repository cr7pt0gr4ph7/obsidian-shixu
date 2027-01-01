export function isImeEvent(ev: KeyboardEvent): boolean {
  return ev.isComposing || ev.key === "Process";
}
