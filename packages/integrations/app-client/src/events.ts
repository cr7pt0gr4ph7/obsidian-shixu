// The change stream: Server-Sent Events read through `fetch`, because `EventSource` cannot send the token
import { STREAM_DEAD_MS } from "#app-client/contract";
import type { QuietTasksClient } from "#app-client/client";
import { isUnpaired } from "#app-client/errors";

export interface SseMessage {
  event: string;
  data: string;
}

/** Reads Server-Sent Events from text that arrives in any pieces; comments and fields other than `event` and `data` are left out */
export function sseParser(onMessage: (m: SseMessage) => void): (chunk: string) => void {
  let rest = "";
  let event = "";
  let data: string[] = [];
  return (chunk) => {
    rest += chunk;
    // A `\r` at the end may be the first half of `\r\n`
    const end = rest.endsWith("\r") ? rest.length - 1 : rest.length;
    const lines = rest.slice(0, end).split(/\r\n|\n|\r/);
    rest = lines.pop()! + rest.slice(end);
    for (const line of lines) {
      if (line === "") {
        if (data.length) onMessage({ event: event || "message", data: data.join("\n") });
        event = "";
        data = [];
        continue;
      }
      const colon = line.indexOf(":");
      if (colon === 0) continue;
      const field = colon < 0 ? line : line.slice(0, colon);
      const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
      if (field === "event") event = value;
      else if (field === "data") data.push(value);
    }
  };
}

export type WatchState =
  | "connecting"
  | "connected"
  /** Obsidian is not reachable; tried again by itself */
  | "unreachable"
  /** The app has to pair again; watching has ended */
  | "unpaired";

export interface WatchOptions {
  /** Load the views again: after connecting if something may have changed since the last event, after a change, and on a new day */
  onChange: (e: { revision: string; today: string | null }) => void;
  onState?: (s: WatchState) => void;
  /** Waits before the next attempts after a lost connection; the last one repeats */
  retryMs?: readonly number[];
  deadMs?: number;
}

export interface Watch {
  close(): void;
  /** Try now instead of waiting, e.g. when the panel becomes visible or after starting Obsidian */
  retry(): void;
}

/** Follow the changes of the vault until `close`, reconnecting as needed */
export function watch(client: QuietTasksClient, o: WatchOptions): Watch {
  const retryMs = o.retryMs ?? [1000, 2000, 5000, 10_000, 30_000];
  const closed = new AbortController();
  let revision: string | null = null;
  let state: WatchState | null = null;
  let wake: (() => void) | null = null;

  const setState = (s: WatchState) => {
    if (closed.signal.aborted || s === state) return;
    state = s;
    o.onState?.(s);
  };

  const onMessage = (m: SseMessage) => {
    if (closed.signal.aborted || !["ready", "change", "day"].includes(m.event)) return;
    let e: { revision?: unknown; today?: unknown };
    try {
      e = JSON.parse(m.data);
    } catch {
      return;
    }
    if (typeof e?.revision !== "string" || (m.event !== "day" && e.revision === revision)) return;
    revision = e.revision;
    o.onChange({ revision, today: typeof e.today === "string" ? e.today : null });
  };

  /** One connection, until it ends; tells whether it was established */
  const connect = async (): Promise<boolean> => {
    const abort = new AbortController();
    const stop = () => abort.abort();
    closed.signal.addEventListener("abort", stop);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const alive = () => {
      clearTimeout(timer);
      timer = setTimeout(stop, o.deadMs ?? STREAM_DEAD_MS);
    };
    let connected = false;
    try {
      alive();
      const res = await client.openEvents(abort.signal);
      if (!res.body) return false;
      connected = true;
      setState("connected");
      const reader = res.body.getReader();
      const text = new TextDecoder();
      const feed = sseParser(onMessage);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return true;
        alive();
        feed(text.decode(value, { stream: true }));
      }
    } catch (e) {
      if (isUnpaired(e)) throw e;
      return connected;
    } finally {
      clearTimeout(timer);
      abort.abort();
      closed.signal.removeEventListener("abort", stop);
    }
  };

  const run = async () => {
    let attempt = 0;
    while (!closed.signal.aborted) {
      setState("connecting");
      try {
        if (await connect()) attempt = 0;
      } catch {
        setState("unpaired");
        return;
      }
      if (closed.signal.aborted) return;
      setState("unreachable");
      const ms = retryMs[Math.min(attempt++, retryMs.length - 1)];
      await new Promise<void>((done) => {
        const timer = setTimeout(done, ms);
        wake = () => {
          clearTimeout(timer);
          attempt = 0;
          done();
        };
      });
      wake = null;
    }
  };
  void run();

  return {
    close: () => {
      closed.abort();
      wake?.();
    },
    retry: () => wake?.(),
  };
}
