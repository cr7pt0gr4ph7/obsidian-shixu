// Every address outside the site, in one place. For a page of the docs, use resolveLink in docs/index.ts

const REPOSITORY = "https://github.com/quiettasksmd/obsidian-quiet-tasks";
const DOCS = `${REPOSITORY}/blob/v2/docs`;

export const LINKS = {
  repository: REPOSITORY,
  /** Opens the plugin's page in Obsidian. Works once the plugin is in Obsidian's community list */
  obsidian: "obsidian://show-plugin?id=quiet-tasks",
  /** Opens the dialog of the BRAT plugin that adds this plugin */
  brat: "obsidian://brat?plugin=quiettasksmd/obsidian-quiet-tasks",
  releases: `${REPOSITORY}/releases`,
  issues: `${REPOSITORY}/issues`,
  newIssue: `${REPOSITORY}/issues/new`,
  /** Opens the editor for a file, whose path follows */
  edit: `${REPOSITORY}/edit/v2/`,
  license: `${REPOSITORY}/blob/v2/LICENSE`,
  // The guides, until the extensions are in their stores: then put the address of the store page here
  chrome: `${DOCS}/external-apps.md#chrome`,
  thunderbird: `${DOCS}/external-apps.md#thunderbird`,
  gnome: `${DOCS}/external-apps.md#gnome`,
};
