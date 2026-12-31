// What `import … from "obsidian"` gets in a browser. test/exports.test.ts in the plugin checks that nothing is missing
import { installDomHelpers } from "./dom";

// Obsidian's helpers are there before any plugin is loaded
if (typeof window !== "undefined" && typeof Node !== "undefined") installDomHelpers();

export { Component, Events, type EventRef } from "./events";
export { Keymap, Scope } from "./keymap";
export { addIcon, getIcon, getIconIds, removeIcon, setIcon, setTooltip } from "./icons";
export { apiVersion, Platform, requireApiVersion } from "./platform";
export { moment, normalizePath, parseYaml, requestUrl, stringifyYaml } from "./util";
export { Menu, MenuItem, MenuSeparator } from "./ui/menu";
export { Modal } from "./ui/modal";
export { Notice } from "./ui/notice";
export { FuzzySuggestModal, SuggestModal } from "./ui/suggestModal";
export { AbstractInputSuggest, PopoverSuggest } from "./ui/inputSuggest";
export {
  BaseComponent,
  ButtonComponent,
  ColorComponent,
  DropdownComponent,
  ExtraButtonComponent,
  SearchComponent,
  Setting,
  SliderComponent,
  TextAreaComponent,
  TextComponent,
  ToggleComponent,
  ValueComponent,
} from "./ui/settings";
export { DataAdapter } from "./vault/adapter";
export { FileManager } from "./vault/fileManager";
export { TAbstractFile, TFile, TFolder } from "./vault/files";
export { MetadataCache } from "./vault/metadataCache";
export { Vault } from "./vault/vault";
export { App } from "./workspace/app";
export { WorkspaceLeaf } from "./workspace/leaf";
export { Plugin, PluginSettingTab } from "./workspace/plugin";
export { SettingTab } from "./workspace/settingsWindow";
export { ItemView, MarkdownView, View } from "./workspace/view";
export { Workspace } from "./workspace/workspace";
