// Opens what the visitor saved, and gives the app its own part of it as `localStorage`. The demo imports this module first:
// the interface language is read from there while modules load
import { DemoState } from "./demoState";

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const browser = browserStorage();
export const state = new DemoState(browser);
Object.defineProperty(window, "localStorage", { value: state.device });
