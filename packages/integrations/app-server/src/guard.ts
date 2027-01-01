// Who may send a request at all. Any program on the computer and any open web page can reach a port on 127.0.0.1, so the
// address alone protects nothing.
import type { IncomingHttpHeaders } from "http";
import { Refusal } from "@quiet-tasks/app-client/refusal";

const EXTENSION_ORIGIN = /^(?:chrome|moz)-extension:\/\/[a-z0-9-]+$/i;

/**
 * Refuse what a web page could send. Returns the origin of a browser extension, or null for a request without one.
 *
 * - The host must be this computer's address with the server's port: a web page whose name was pointed at 127.0.0.1
 *   (DNS rebinding) sends its own name.
 * - Of browsers, only extensions may ask. A web page's `no-cors` GET has no `Origin`, only `Sec-Fetch-Site`, which is
 *   `none` for extensions of Chrome and `same-origin` for those of Thunderbird; the server has no page that could send it.
 */
// @tg: implements:: [[openspec:external-apps#No access for web pages]]
// @tg: implements:: [[decisions#Web pages refused by what browsers send]]
export function senderOrigin(headers: IncomingHttpHeaders, port: number): string | null {
  const page = () => new Refusal("forbidden", "Web pages have no access");
  if (headers.host !== `127.0.0.1:${port}`) throw new Refusal("forbidden", "Wrong Host");
  const site = headers["sec-fetch-site"];
  if (site !== undefined && site !== "none" && site !== "same-origin") throw page();
  const { origin } = headers;
  if (origin !== undefined && !EXTENSION_ORIGIN.test(origin)) throw page();
  return origin ?? null;
}

/** The token of an `Authorization: Bearer …` header, or null */
export function bearerToken(headers: IncomingHttpHeaders): string | null {
  return /^Bearer ([\w-]{1,200})$/.exec(headers.authorization ?? "")?.[1] ?? null;
}
