// A program outside Obsidian that talks to the plugin's local server, for the tests of external apps
import * as http from "node:http";
import { createRequire } from "node:module";
import type { View } from "@quiet-tasks/app-client";
import { Platform } from "obsidian";
import { vi } from "vitest";
import { setup, type Harness, type SetupOptions } from "./harness";

type Win = { require?: unknown };

/** Give the plugin Node, as Obsidian does on computers. `undoNode` in `afterEach` */
export function provideNode() {
  (window as unknown as Win).require = createRequire(import.meta.url);
}
export function undoNode() {
  delete (window as unknown as Win).require;
  Platform.isMobile = false;
}

// Answers have whatever the test looks at
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Answer { status: number; headers: http.IncomingHttpHeaders; body: any }

export const portOf = (h: Harness) =>
  vi.waitFor(() => {
    const s = h.plugin.externalApps!.state;
    if (s.kind !== "running") throw new Error(s.kind);
    return s.port;
  });

export function send(port: number, method: string, path: string, headers: http.OutgoingHttpHeaders = {}, body?: string): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, method, path, headers, agent: false }, (res) => {
      let text = "";
      res.setEncoding("utf8").on("data", (c) => (text += c)).on("error", reject).on("end", () => resolve({ status: res.statusCode!, headers: res.headers, body: text ? JSON.parse(text) : null }));
    });
    req.on("error", reject);
    req.end(body);
  });
}

let keys = 0;

export class AppClient {
  constructor(
    readonly h: Harness,
    readonly port: number,
    readonly token: string,
    readonly id: string
  ) {}

  request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    return send(
      this.port,
      method,
      `/v1${path}`,
      { ...(this.token ? { authorization: `Bearer ${this.token}` } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      body === undefined ? undefined : JSON.stringify(body)
    );
  }
  get(path: string) {
    return this.request("GET", path);
  }
  post(path: string, body?: unknown, key = `key-${++keys}`) {
    return this.request("POST", path, body, { "idempotency-key": key });
  }
  async view(path: string): Promise<View> {
    const r = await this.get(`/views/${path}`);
    if (r.status !== 200) throw new Error(`${path}: ${r.status}`);
    return r.body;
  }
  /** The id of the task with this title */
  async idOf(title: string, list = "Inbox"): Promise<string> {
    const v = await this.view(`list?completed=true&list=${encodeURIComponent(list)}`);
    return [...v.tasks, ...v.completed!].find((t) => t.title === title)!.id;
  }
  /** Read the change stream; `text` grows with what arrives */
  events() {
    const s = { text: "", ended: false, close: () => {}, count: (event: string) => s.text.split(`event: ${event}\n`).length - 1 };
    return new Promise<typeof s>((resolve, reject) => {
      const req = http.get({ host: "127.0.0.1", port: this.port, path: "/v1/events", headers: { authorization: `Bearer ${this.token}` }, agent: false }, (res) => {
        res.setEncoding("utf8").on("data", (c) => (s.text += c)).on("close", () => (s.ended = true)).on("error", () => {});
        resolve(s);
      });
      s.close = () => void req.destroy();
      req.on("error", reject);
    });
  }
  /** The same app after Obsidian was restarted */
  async restart(): Promise<AppClient> {
    await this.h.restart(false);
    return new AppClient(this.h, await portOf(this.h), this.token, this.id);
  }
}

/** The plugin with its server on and an app connected */
export async function withApp(opts: SetupOptions = {}): Promise<{ h: Harness; app: AppClient }> {
  const h = await setup({ open: false, files: { Inbox: "- [ ] a\n" }, ...opts });
  const external = h.plugin.externalApps!;
  await external.setEnabled(true);
  const { app, token } = external.apps.add("Chrome", "chrome");
  return { h, app: new AppClient(h, await portOf(h), token, app.id) };
}
