// Asks Obsidian to let the extension in.
import {ApiError, findServers, parseConnection, send} from './api.js';

/**
 * @typedef {import('./api.js').Platform} Platform
 * @typedef {import('./api.js').Connection} Connection
 *
 * `busy`: Obsidian is answering another app, or refused one a moment ago. `unreachable`: no vault with the setting on.
 *
 * @typedef {'denied' | 'expired' | 'busy' | 'cancelled' | 'unreachable'} PairingFailure
 */

const POLL_MS = 1000;

// @tg: implements:: [[openspec:gnome-extension#Connecting to a vault]]
// @tg: implements:: [[decisions#Apps confirmed in Obsidian with a code]]
/**
 * Ask every open vault. The first one where the user allows it is connected; the question in the others is withdrawn.
 *
 * @param {Platform} platform
 * @returns {{code: string, result: Promise<Connection | PairingFailure>, cancel: () => void}} `code` is for the user to
 *     compare with the one in Obsidian
 */
export function pair(platform) {
    const code = `${parseInt(platform.sha256(platform.randomId()).slice(0, 8), 16) % 1000000}`.padStart(6, '0');
    let over = false;
    /** Ends the waits between two questions @type {Set<() => void>} */
    const waits = new Set();
    const stop = () => {
        over = true;
        for (const end of waits)
            end();
    };
    const wait = () => new Promise(resolve => {
        const end = () => {
            clearTimeout(timer);
            waits.delete(end);
            resolve(undefined);
        };
        const timer = setTimeout(end, POLL_MS);
        waits.add(end);
    });

    /**
     * @param {{port: number, server: string}} vault
     * @returns {Promise<Connection | PairingFailure>}
     */
    const ask = async ({port, server}) => {
        try {
            const {id} = await send(platform, port, 'POST', '/pairing',
                {body: {app: {name: 'GNOME Shell', kind: 'gnome'}, code}});
            const path = `/pairing/${encodeURIComponent(id)}`;
            for (;;) {
                if (over) {
                    await send(platform, port, 'DELETE', path).catch(() => {});
                    return 'cancelled';
                }
                const answer = await send(platform, port, 'GET', path);
                if (answer.state === 'approved' && !over) {
                    stop();
                    const {app, token, vault, openUrl} = answer;
                    return parseConnection(JSON.stringify(
                        {port, server, appId: app.id, token, vault: vault.name, openUrl})) ?? 'unreachable';
                }
                if (answer.state === 'denied' || answer.state === 'expired')
                    return answer.state;
                await wait();
            }
        } catch (error) {
            const errorCode = error instanceof ApiError ? error.code : '';
            return errorCode === 'too-many' ? 'busy' : errorCode === 'not-found' ? 'expired' : 'unreachable';
        }
    };

    const run = async () => {
        const vaults = await findServers(platform);
        const answers = await Promise.all(vaults.map(ask));
        return answers.find(answer => typeof answer === 'object') ??
            /** @type {const} */ (['cancelled', 'denied', 'expired', 'busy']).find(state => answers.includes(state)) ??
            'unreachable';
    };
    return {code, result: run(), cancel: stop};
}
