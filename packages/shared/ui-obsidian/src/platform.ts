/** Where a setting applies: on every device, only on desktop devices, only on mobile devices (Obsidian's mobile app), or nowhere */
export type PlatformChoice = "on" | "desktop" | "mobile" | "off";

export const PLATFORM_CHOICES: readonly PlatformChoice[] = ["on", "desktop", "mobile", "off"];

/** Whether a `PlatformChoice` setting applies on this device (`mobile`: Obsidian runs as its mobile app) */
export function platformChoiceApplies(choice: PlatformChoice, mobile: boolean): boolean {
  return choice === "on" || choice === (mobile ? "mobile" : "desktop");
}
