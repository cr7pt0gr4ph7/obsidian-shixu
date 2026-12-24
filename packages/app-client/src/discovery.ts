// Finding the servers of open vaults on the plugin's ports
import { API_VERSION, PORTS, SERVICE_NAME, type Hello } from "#app-client/contract";
import { randomHex, serverProof, sha256Hex } from "#app-client/proof";
import { defaultFetch, request, type Fetch } from "#app-client/transport";

/** What a client saves after pairing. The token is a secret: keep it in the extension's local storage or a keyring, never in synced storage */
export interface Connection {
  /** Where the server was seen last; it may move when several vaults are open */
  port: number;
  /** The `server` of its `Hello` */
  server: string;
  appId: string;
  token: string;
  vault: { id: string; name: string };
  /** Starts Obsidian with the vault, see `Info.openUrl` */
  openUrl: string;
}

export interface FoundServer {
  port: number;
  hello: Hello;
}

export interface DiscoveryOptions {
  fetch?: Fetch;
  ports?: readonly number[];
  /** Wait this long for each port; the plugin answers in a few milliseconds */
  timeoutMs?: number;
}

function isHello(x: unknown): x is Hello {
  const h = x as Partial<Hello> | null;
  return !!h && typeof h === "object" && h.service === SERVICE_NAME && typeof h.server === "string" && Array.isArray(h.versions);
}

/** Ask one port for its greeting; null if there is no server of Quiet Tasks */
export async function hello(port: number, o: DiscoveryOptions = {}, query = ""): Promise<Hello | null> {
  try {
    const h = await request<unknown>(o.fetch ?? defaultFetch, port, `/hello${query}`, { timeoutMs: o.timeoutMs ?? 1500 });
    return isHello(h) ? h : null;
  } catch {
    return null;
  }
}

/** The servers of all open vaults that speak this version of the interface */
export async function findServers(o: DiscoveryOptions = {}): Promise<FoundServer[]> {
  const found = await Promise.all((o.ports ?? PORTS).map(async (port) => ({ port, hello: await hello(port, o) })));
  return found.filter((f): f is FoundServer => !!f.hello && f.hello.versions.includes(API_VERSION));
}

export type Located =
  | { state: "found"; port: number }
  /** The server of the vault is there but does not know the app any more */
  | { state: "unpaired" }
  | { state: "unreachable" };

/** Find the server a connection belongs to, first on its last port, and make sure that it knows the token without sending it */
export async function locate(c: Pick<Connection, "port" | "server" | "appId" | "token">, o: DiscoveryOptions = {}): Promise<Located> {
  const hash = await sha256Hex(c.token);
  const probe = async (port: number): Promise<Located> => {
    const nonce = randomHex();
    const h = await hello(port, o, `?app=${encodeURIComponent(c.appId)}&nonce=${nonce}`);
    if (!h || h.server !== c.server) return { state: "unreachable" };
    if (h.proof === undefined) return { state: "unpaired" };
    return h.proof === (await serverProof(hash, nonce, port)) ? { state: "found", port } : { state: "unreachable" };
  };
  const last = await probe(c.port);
  if (last.state === "found") return last;
  const others = await Promise.all((o.ports ?? PORTS).filter((p) => p !== c.port).map(probe));
  return others.find((r) => r.state === "found") ?? [last, ...others].find((r) => r.state === "unpaired") ?? { state: "unreachable" };
}
