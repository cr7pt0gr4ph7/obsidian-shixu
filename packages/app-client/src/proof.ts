// Random ids and the proof by which a client recognizes the server it was paired with before it sends its token.
// Any program can listen on the plugin's ports while Obsidian is closed, and would otherwise be handed the token.

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const utf8 = (s: string) => new TextEncoder().encode(s);

/** `bytes` random bytes as hexadecimal digits */
export function randomHex(bytes = 16): string {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** Six random digits, shown by the client and by Obsidian while pairing */
export function randomCode(): string {
  return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
}

/** The code as it is shown: two groups are easier to compare. Obsidian writes it the same way */
export const spacedCode = (code: string): string => `${code.slice(0, 3)} ${code.slice(3)}`;

export async function sha256Hex(text: string): Promise<string> {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(text))));
}

/**
 * HMAC-SHA256 of `<nonce>:<port>`, as hexadecimal digits. The key is the text of the token's SHA-256 in lowercase
 * hexadecimal digits, which is all that the plugin keeps of the token. The port is included so that a program on another
 * port cannot pass on the proof of the real server.
 */
// @tg: implements:: [[decisions#Server proves itself before the token is sent]]
export async function serverProof(tokenHash: string, nonce: string, port: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", utf8(tokenHash), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, utf8(`${nonce}:${port}`))));
}
