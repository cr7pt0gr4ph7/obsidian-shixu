// Every address outside the site, in one place

const REPOSITORY = "https://github.com/quiettasksmd/obsidian-quiet-tasks";
const DOCS = `${REPOSITORY}/blob/v2/docs`;

export const LINKS = {
  repository: REPOSITORY,
  /** Opens the plugin's page in Obsidian. Works once the plugin is in Obsidian's community list */
  obsidian: "obsidian://show-plugin?id=quiet-tasks",
  releases: `${REPOSITORY}/releases`,
  issues: `${REPOSITORY}/issues`,
  license: `${REPOSITORY}/blob/v2/LICENSE`,
  fileFormat: `${DOCS}/file-format.md`,
  searchSyntax: `${DOCS}/search-syntax.md`,
  // The guides, until the extensions are in their stores: then put the address of the store page here
  chrome: `${DOCS}/external-apps.md#chrome`,
  thunderbird: `${DOCS}/external-apps.md#thunderbird`,
  gnome: `${DOCS}/external-apps.md#gnome`,
};
