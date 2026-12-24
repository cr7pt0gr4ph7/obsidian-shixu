// The parts of Thunderbird's Manifest V3 API that `@types/thunderbird-webext-browser` lacks; it describes Manifest V2
declare namespace browser.alarms {
  interface Alarm {
    name: string;
  }
  function create(name: string, info: { periodInMinutes: number }): void;
  function get(name: string): Promise<Alarm | undefined>;
  function clear(name: string): Promise<boolean>;
  const onAlarm: { addListener(callback: (alarm: Alarm) => void): void };
}

declare namespace browser.scripting {
  function executeScript(injection: { target: { tabId: number }; func: () => unknown }): Promise<{ frameId: number; result?: unknown }[]>;
}
