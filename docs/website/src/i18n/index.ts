import { en } from "./en";

/** The texts of the page in every language. A new language is a file like en.ts, an entry here and a page in src/pages */
export const TEXTS = { en };

export type Lang = keyof typeof TEXTS;
export type Texts = (typeof TEXTS)[Lang];
