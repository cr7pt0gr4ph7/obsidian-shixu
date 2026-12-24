// Pairing: the user allows the app in Obsidian, and the app gets a token of its own
import type { AppKind, PairingRequest, PairingStarted, PairingState } from "#app-client/contract";
import { findServers, type Connection, type DiscoveryOptions, type FoundServer } from "#app-client/discovery";
import { ApiError } from "#app-client/errors";
import { randomCode } from "#app-client/proof";
import { defaultFetch, request } from "#app-client/transport";

export type PairingResult =
  | { state: "approved"; connection: Connection }
  | { state: "denied" }
  /** Nobody answered in time */
  | { state: "expired" }
  /** Obsidian is answering another request, or was asked again right after a refusal */
  | { state: "busy" }
  | { state: "cancelled" }
  /** No open vault with the setting turned on */
  | { state: "unreachable" };

export interface PairingOptions extends DiscoveryOptions {
  /** How Obsidian names the app, e.g. "Chrome" */
  name: string;
  kind: AppKind;
  pollMs?: number;
}

export interface PairingAttempt {
  /** Show this to the user, who compares it with the one in Obsidian */
  code: string;
  result: Promise<PairingResult>;
  cancel(): void;
}

/**
 * Ask every open vault to allow the app. The vault where the user answers "Allow" is the one connected; the questions in
 * the others are withdrawn. The attempt lives as long as the page that started it.
 */
// @tg: implements:: [[decisions#Apps confirmed in Obsidian with a code]]
export function pair(o: PairingOptions): PairingAttempt {
  const code = randomCode();
  const abort = new AbortController();
  return { code, result: run(o, code, abort), cancel: () => abort.abort() };
}

async function run(o: PairingOptions, code: string, abort: AbortController): Promise<PairingResult> {
  const servers = await findServers(o);
  if (abort.signal.aborted) return { state: "cancelled" };
  if (!servers.length) return { state: "unreachable" };
  // Ends the other questions once one is answered with "Allow"
  const others = new AbortController();
  abort.signal.addEventListener("abort", () => others.abort());
  const results = await Promise.all(
    servers.map(async (s) => {
      const r = await ask(s, o, code, others.signal);
      if (r.state === "approved") others.abort();
      return r;
    })
  );
  const approved = results.find((r) => r.state === "approved");
  if (approved) return approved;
  if (abort.signal.aborted) return { state: "cancelled" };
  for (const state of ["denied", "expired", "busy"] as const) if (results.some((r) => r.state === state)) return { state };
  return { state: "unreachable" };
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((done) => {
    const timer = setTimeout(finish, ms);
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      done();
    }
    signal.addEventListener("abort", finish);
    if (signal.aborted) finish();
  });

/** Ask one vault and wait for the answer */
async function ask(s: FoundServer, o: PairingOptions, code: string, signal: AbortSignal): Promise<PairingResult> {
  const fetcher = o.fetch ?? defaultFetch;
  const body: PairingRequest = { app: { name: o.name, kind: o.kind }, code };
  try {
    const { id } = await request<PairingStarted>(fetcher, s.port, "/pairing", { method: "POST", body });
    const path = `/pairing/${encodeURIComponent(id)}`;
    for (;;) {
      if (signal.aborted) {
        await request(fetcher, s.port, path, { method: "DELETE" }).catch(() => undefined);
        return { state: "cancelled" };
      }
      const p = await request<PairingState>(fetcher, s.port, path);
      if (p.state === "approved") {
        return {
          state: "approved",
          connection: { port: s.port, server: s.hello.server, appId: p.app.id, token: p.token, vault: p.vault, openUrl: p.openUrl },
        };
      }
      if (p.state !== "pending") return { state: p.state };
      await wait(o.pollMs ?? 700, signal);
    }
  } catch (e) {
    if (e instanceof ApiError && e.code === "too-many") return { state: "busy" };
    if (e instanceof ApiError && e.code === "not-found") return { state: "expired" };
    return { state: "unreachable" };
  }
}
