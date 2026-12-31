/** The demo as built by packages/plugin/dev/build.mjs, see astro.config.mjs */
declare module "virtual:demo-app" {
  interface DemoFile {
    name: string;
    text: string;
  }
  export const script: DemoFile;
  export const styles: DemoFile;
  /** Loaded by the script when a visitor exports the tasks */
  export const zipScript: DemoFile;
}

/** The web app on a folder, built in the same way */
declare module "virtual:vault-app" {
  export const script: { name: string; text: string };
  export const styles: { name: string; text: string };
}
