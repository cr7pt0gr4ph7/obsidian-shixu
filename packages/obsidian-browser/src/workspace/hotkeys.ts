// The commands of the plugins and the hotkeys they are bound to
import { Keymap, Scope } from "../keymap";
import { Platform } from "../platform";

export interface Hotkey {
  modifiers: string[];
  key: string;
}
export interface Command {
  id: string;
  name: string;
  icon?: string;
  hotkeys?: Hotkey[];
  callback?: () => unknown;
  checkCallback?: (checking: boolean) => boolean | void;
}

export class Commands {
  commands: Record<string, Command> = {};

  addCommand(command: Command) {
    this.commands[command.id] = command;
  }
  removeCommand(id: string) {
    delete this.commands[id];
  }
  /** The commands that can run now */
  listCommands(): Command[] {
    return Object.values(this.commands).filter((c) => !c.checkCallback || c.checkCallback(true));
  }
  /** Runs a command; whether it could */
  executeCommandById(id: string): boolean {
    const command = this.commands[id];
    if (!command) return false;
    if (command.checkCallback) {
      if (!command.checkCallback(true)) return false;
      command.checkCallback(false);
    } else if (command.callback) command.callback();
    else return false;
    return true;
  }
}

export class HotkeyManager {
  /** By command id; an empty list means that the user removed the command's hotkeys */
  customKeys: Record<string, Hotkey[]> = {};

  constructor(private commands: Commands) {}

  /** The hotkeys the user chose, or undefined */
  getHotkeys(id: string): Hotkey[] | undefined {
    return this.customKeys[id];
  }
  getDefaultHotkeys(id: string): Hotkey[] | undefined {
    return this.commands.commands[id]?.hotkeys;
  }
  setHotkeys(id: string, hotkeys: Hotkey[]) {
    this.customKeys[id] = hotkeys;
  }

  /** Runs the command that a key press is bound to; whether there is one that can run now */
  run(ev: KeyboardEvent): boolean {
    for (const id of Object.keys(this.commands.commands)) {
      const hotkeys = this.getHotkeys(id) ?? this.getDefaultHotkeys(id) ?? [];
      if (hotkeys.some((h) => matches(h, ev)) && this.commands.executeCommandById(id)) return true;
    }
    return false;
  }
}

function matches({ modifiers, key }: Hotkey, ev: KeyboardEvent): boolean {
  const wanted = (m: "Ctrl" | "Meta" | "Alt" | "Shift") => modifiers.includes(m) || (modifiers.includes("Mod") && m === (Platform.isMacOS ? "Meta" : "Ctrl"));
  if ((["Ctrl", "Meta", "Alt", "Shift"] as const).some((m) => wanted(m) !== Keymap.isModifier(ev, m))) return false;
  return ev.key.toLowerCase() === key.toLowerCase() || ev.code === `Key${key.toUpperCase()}` || ev.code === `Digit${key}`;
}

/** The scope under all others: the hotkeys work wherever no menu or dialog has the keys */
export function hotkeyScope(hotkeys: HotkeyManager): Scope {
  const scope = new Scope();
  scope.register(null, null, (ev) => (hotkeys.run(ev) ? false : undefined));
  return scope;
}
