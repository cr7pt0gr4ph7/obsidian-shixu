// Requests to the servers of open vaults, as docs/external-apps-api.md describes them. No GNOME import, so it is tested
// in Node against the mock server of packages/integrations/app-client.

/**
 * What differs between GNOME and Node.
 *
 * @typedef {object} HttpRequest
 * @property {string} method
 * @property {number} port
 * @property {string} path
 * @property {Record<string, string>} headers
 * @property {string} [body] JSON
 * @property {number} timeoutMs
 *
 * @typedef {object} HttpAnswer
 * @property {number} status
 * @property {string} text
 * @property {string | null} retryAfter The header `Retry-After`
 *
 * @typedef {object} StreamRequest
 * @property {number} port
 * @property {string} path
 * @property {Record<string, string>} headers
 * @property {(line: string) => void} onLine
 *
 * @typedef {object} Platform
 * @property {(request: HttpRequest) => Promise<HttpAnswer>} request Rejects without an answer
 * @property {(request: StreamRequest) => {ended: Promise<number>, cancel: () => void}} stream `ended` has the status.
 *     Only lines of an answer with status 200 are read. 90 seconds without data end the stream
 * @property {(text: string) => string} sha256 Lowercase hexadecimal digits
 * @property {(key: string, text: string) => string} hmacSha256
 * @property {() => string} randomId
 * @property {() => void} dispose Cancels all requests and streams
 *
 * @typedef {object} Connection What is stored after pairing
 * @property {number} port Where the server was; it may move when several vaults are open
 * @property {string} server
 * @property {string} appId
 * @property {string} token
 * @property {string} vault The vault's name
 * @property {string} openUrl
 */

const PORTS = Array.from({length: 10}, (_, i) => 27184 + i);
const VERSION = 1;
const HELLO_TIMEOUT_MS = 1500;
const TIMEOUT_MS = 15000;

/** The server answered with an error */
export class ApiError extends Error {
    /**
     * @param {string} code
     * @param {number} status
     * @param {string | null} [retryAfter] Seconds
     */
    constructor(code, status, retryAfter = null) {
        super(`${status} ${code}`);
        this.name = 'ApiError';
        this.code = code;
        this.status = status;
        /** Null if the server did not say how long to wait */
        this.retryAfterMs = /^\d{1,6}$/.test(retryAfter ?? '') ? Number(retryAfter) * 1000 : null;
    }
}

/**
 * Send a request and return the JSON of the answer, or null if it has none.
 *
 * @param {Platform} platform
 * @param {number} port
 * @param {string} method
 * @param {string} path Without the version
 * @param {{token?: string, key?: string, body?: object, timeoutMs?: number}} [options]
 * @returns {Promise<any>}
 */
export async function send(platform, port, method, path, {token, key, body, timeoutMs = TIMEOUT_MS} = {}) {
    /** @type {Record<string, string>} */
    const headers = {};
    if (token)
        headers['Authorization'] = `Bearer ${token}`;
    if (key)
        headers['Idempotency-Key'] = key;
    const {status, text, retryAfter} = await platform.request({
        method, port, path: `/v${VERSION}${path}`, headers, timeoutMs, ...body && {body: JSON.stringify(body)},
    });
    /** @type {any} */
    let answer = null;
    try {
        answer = JSON.parse(text);
    } catch {
        // An empty answer, or not one of the plugin's server
    }
    if (status < 200 || status >= 300)
        throw new ApiError(typeof answer?.error?.code === 'string' ? answer.error.code : 'internal', status, retryAfter);
    return answer;
}

/**
 * @param {Platform} platform
 * @param {number} port
 * @param {string} [query]
 * @returns {Promise<{server: string, proof?: unknown} | null>} Null if no server of Quiet Tasks answers there
 */
async function hello(platform, port, query = '') {
    try {
        const answer = await send(platform, port, 'GET', `/hello${query}`, {timeoutMs: HELLO_TIMEOUT_MS});
        const ok = answer?.service === 'quiet-tasks' && typeof answer.server === 'string' &&
            Array.isArray(answer.versions) && answer.versions.includes(VERSION);
        return ok ? answer : null;
    } catch {
        return null;
    }
}

/**
 * The servers of all open vaults.
 *
 * @param {Platform} platform
 */
export async function findServers(platform) {
    const found = await Promise.all(PORTS.map(async port => ({port, server: (await hello(platform, port))?.server})));
    return found.flatMap(({port, server}) => server === undefined ? [] : [{port, server}]);
}

// @tg: implements:: [[decisions#Server proves itself before the token is sent]]
/**
 * Find the server of the connection's vault, first where it was last, and let it prove that it knows the token.
 *
 * @param {Platform} platform
 * @param {Connection} connection
 * @param {number} lastPort
 * @returns {Promise<number | 'unpaired' | null>} Its port, `unpaired` if it does not know the extension, or null
 */
export async function locate(platform, {server, appId, token}, lastPort) {
    const key = platform.sha256(token);
    /** @type {(port: number) => Promise<number | 'unpaired' | null>} */
    const probe = async port => {
        const nonce = platform.randomId();
        const answer = await hello(platform, port, `?app=${encodeURIComponent(appId)}&nonce=${nonce}`);
        if (answer?.server !== server)
            return null;
        if (answer.proof === undefined)
            return 'unpaired';
        return answer.proof === platform.hmacSha256(key, `${nonce}:${port}`) ? port : null;
    };
    const last = await probe(lastPort);
    if (typeof last === 'number')
        return last;
    const results = [last, ...await Promise.all(PORTS.filter(port => port !== lastPort).map(probe))];
    return results.find(result => typeof result === 'number') ?? results.find(result => result !== null) ?? null;
}

/**
 * Read the stored connection.
 *
 * @param {string} json
 * @returns {Connection | null} Null if there is none, or something in it cannot be right
 */
export function parseConnection(json) {
    let c;
    try {
        c = JSON.parse(json);
    } catch {
        return null;
    }
    const ok = PORTS.includes(c?.port) && ['server', 'appId', 'vault'].every(key => typeof c[key] === 'string') &&
        /^[\w-]{1,200}$/.test(c.token) && /^obsidian:\/\//.test(c.openUrl);
    return ok ? c : null;
}
