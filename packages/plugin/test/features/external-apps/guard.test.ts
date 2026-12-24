import type { IncomingHttpHeaders } from "node:http";
import { describe, expect, it } from "vitest";
import { bearerToken, senderOrigin } from "#obsidian-plugin/features/external-apps/guard";
import { Refusal } from "#obsidian-plugin/features/external-apps/refusal";

const PORT = 27184;
const check = (headers: IncomingHttpHeaders) => senderOrigin({ host: "127.0.0.1:27184", ...headers }, PORT);
const refused = (headers: IncomingHttpHeaders) => {
  try {
    check(headers);
  } catch (e) {
    return (e as Refusal).code === "forbidden";
  }
  return false;
};

describe("requests to the local server", () => {
  // The headers in these tests are what browsers and Node sent in an experiment, see lat.md/constraints.md
  it("lets programs and extensions through, and tells their origin", () => {
    expect(check({})).toBeNull();
    expect(check({ "sec-fetch-site": "none" })).toBeNull();
    expect(check({ "sec-fetch-site": "same-origin" })).toBeNull();
    for (const origin of ["chrome-extension://abcdefghijklmnopabcdefghijklmnop", "moz-extension://6a0c1b7e-1c1e-4d3f-9f3e-0a1b2c3d4e5f"]) expect(check({ origin })).toBe(origin);
  });

  it("refuses other hosts, also this computer's other names", () => {
    for (const host of ["evil.example:27184", "127.0.0.1:27185", "127.0.0.1", "localhost:27184", undefined]) expect(refused({ host })).toBe(true);
  });

  it("refuses web pages, also when the browser sends no origin", () => {
    for (const origin of ["https://example.com", "null", "http://127.0.0.1:27184", "https://example.com/chrome-extension://abc"]) expect(refused({ origin })).toBe(true);
    for (const site of ["cross-site", "same-site"]) expect(refused({ "sec-fetch-site": site })).toBe(true);
  });

  it("reads the token", () => {
    expect(bearerToken({ authorization: "Bearer a-b_1" })).toBe("a-b_1");
    for (const authorization of [undefined, "Basic abc", "Bearer ", "Bearer a b"]) expect(bearerToken({ authorization })).toBeNull();
  });
});
