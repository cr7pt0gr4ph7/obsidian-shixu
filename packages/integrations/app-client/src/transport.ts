// One HTTP request to a server on this computer, with a time limit and the errors of errors.ts
import type { ErrorBody } from "#app-client/contract";
import { ApiError, UnreachableError } from "#app-client/errors";

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export interface RequestOptions {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
  token?: string;
  /** Sent as `Idempotency-Key` */
  key?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export const baseUrl = (port: number) => `http://127.0.0.1:${port}/v1`;

/** The `fetch` of the page or worker; called through a function because browsers refuse it as a method of another object */
export const defaultFetch: Fetch = (url, init) => fetch(url, init);

/** The headers of a request; only names a browser lets an extension set */
export function headersOf(o: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = {};
  if (o.token) headers.Authorization = `Bearer ${o.token}`;
  if (o.key) headers["Idempotency-Key"] = o.key;
  if (o.body !== undefined) headers["Content-Type"] = "application/json";
  return headers;
}

/** The error a response with an error status stands for */
export async function errorOf(res: Response): Promise<ApiError> {
  const seconds = Number(res.headers.get("Retry-After"));
  const retry = res.headers.has("Retry-After") && Number.isFinite(seconds) ? seconds * 1000 : null;
  const body = (await res.json().catch(() => null)) as Partial<ErrorBody> | null;
  return new ApiError(body?.error?.code ?? "internal", res.status, body?.error?.message ?? `HTTP ${res.status}`, retry);
}

/** Send a request and read its JSON answer; null for 204 */
export async function request<T>(fetcher: Fetch, port: number, path: string, o: RequestOptions = {}): Promise<T> {
  const abort = new AbortController();
  const stop = () => abort.abort();
  const timer = setTimeout(stop, o.timeoutMs ?? 10_000);
  if (o.signal?.aborted) stop();
  o.signal?.addEventListener("abort", stop);
  try {
    let res: Response;
    try {
      res = await fetcher(baseUrl(port) + path, {
        method: o.method ?? "GET",
        headers: headersOf(o),
        body: o.body === undefined ? undefined : JSON.stringify(o.body),
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: abort.signal,
      });
    } catch {
      throw new UnreachableError();
    }
    if (!res.ok) throw await errorOf(res);
    if (res.status === 204) return null as T;
    try {
      return (await res.json()) as T;
    } catch {
      // Cut off, or not our server
      throw new UnreachableError("The answer could not be read");
    }
  } finally {
    clearTimeout(timer);
    o.signal?.removeEventListener("abort", stop);
  }
}
