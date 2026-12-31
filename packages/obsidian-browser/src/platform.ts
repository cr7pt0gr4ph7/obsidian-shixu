// What the app runs on, and the version of Obsidian's API the package stands for

const nav = typeof navigator === "undefined" ? null : navigator;
const agent = nav?.userAgent ?? "";
const isMacOS = /Mac/.test(nav?.platform ?? "") && !((nav?.maxTouchPoints ?? 0) > 1);
const isIos = /iPhone|iPad|iPod/.test(agent) || (/Mac/.test(nav?.platform ?? "") && !isMacOS);
const isAndroid = /Android/.test(agent);
const isMobile = isIos || isAndroid;
const isPhone = /iPhone|iPod/.test(agent) || (isAndroid && /Mobile/.test(agent));

/** As in Obsidian, but neither the desktop nor the mobile app: there is no Node.js, and no device API */
export const Platform = {
  isDesktop: !isMobile,
  isMobile,
  isDesktopApp: false,
  isMobileApp: false,
  isIosApp: false,
  isAndroidApp: false,
  isPhone,
  isTablet: isMobile && !isPhone,
  isMacOS,
  isWin: /Win/.test(nav?.platform ?? ""),
  isLinux: /Linux/.test(nav?.platform ?? "") && !isAndroid,
  isSafari: /Safari/.test(agent) && !/Chrom(e|ium)/.test(agent),
  hasPhysicalKeyboard: !isMobile,
  resourcePathPrefix: "",
};

/**
 * The API version the package reports. Settings tabs are shown through their `display()`, as before 1.13. It is an
 * object, so that tests can stand in for another version.
 */
export const apiVersion = { current: "1.12.0" };

export function requireApiVersion(version: string): boolean {
  const have = apiVersion.current.split(".").map(Number);
  const want = version.split(".").map(Number);
  for (let i = 0; i < Math.max(have.length, want.length); i++) {
    const d = (have[i] ?? 0) - (want[i] ?? 0);
    if (d) return d > 0;
  }
  return true;
}
