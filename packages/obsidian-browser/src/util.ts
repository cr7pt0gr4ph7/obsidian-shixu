// Functions of the module that belong to none of its classes
import momentLib from "moment";
import { parse, stringify } from "yaml";

/** Obsidian's copy of Moment.js */
export const moment = momentLib;

/** A path as the vault spells it: `/` between the names and none around them; the root is "/" */
export function normalizePath(path: string): string {
  const p = path
    .replace(/[\\/]+/g, "/")
    .replace(/^\/|\/$/g, "")
    .replace(/[\u00a0\u202f]/g, " ")
    .normalize("NFC");
  return p || "/";
}

export function parseYaml(yaml: string): any {
  return parse(yaml);
}
export function stringifyYaml(value: unknown): string {
  return stringify(value);
}

export interface RequestUrlParam {
  url: string;
  method?: string;
  contentType?: string;
  body?: string | ArrayBuffer;
  headers?: Record<string, string>;
  /** Fail for a status of 400 and above (default) */
  throw?: boolean;
}
export interface RequestUrlResponse {
  status: number;
  headers: Record<string, string>;
  arrayBuffer: ArrayBuffer;
  text: string;
  json: any;
}

/**
 * Obsidian's `requestUrl` through the browser's `fetch`. Obsidian also reads addresses that don't allow other sites to
 * read them; a page can't, and the request fails as if there were no connection
 */
export function requestUrl(request: RequestUrlParam | string): Promise<RequestUrlResponse> & { text: Promise<string>; json: Promise<any>; arrayBuffer: Promise<ArrayBuffer> } {
  const r: RequestUrlParam = typeof request === "string" ? { url: request } : request;
  const send = async (): Promise<RequestUrlResponse> => {
    const headers = { ...r.headers, ...(r.contentType ? { "Content-Type": r.contentType } : {}) };
    const res = await fetch(r.url, { method: r.method, headers, body: r.body });
    if (r.throw !== false && res.status >= 400) throw Object.assign(new Error(`Request failed, status ${res.status}`), { status: res.status });
    const arrayBuffer = await res.arrayBuffer();
    const text = new TextDecoder().decode(arrayBuffer);
    return {
      status: res.status,
      headers: Object.fromEntries(res.headers.entries()),
      arrayBuffer,
      text,
      // Read when asked for: the answer of most requests isn't JSON
      get json() {
        return JSON.parse(text);
      },
    };
  };
  const answer = send();
  const part = <T>(get: (res: RequestUrlResponse) => T) => {
    const p = answer.then(get);
    // An error in a part matters only to those who use it
    p.catch(() => {});
    return p;
  };
  return Object.assign(answer, { text: part((a) => a.text), arrayBuffer: part((a) => a.arrayBuffer), json: part((a) => a.json) });
}
