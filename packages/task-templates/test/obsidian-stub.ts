// The parts of Obsidian the modules under test run at import time or call. Templates in a vault are tested in the plugin
// (packages/plugin/test/ui/templates.test.ts), against its in-memory vault.
import momentLib from "moment";

/** Obsidian's copy of Moment.js, in English as in the tests' Obsidian */
export const moment = momentLib;
