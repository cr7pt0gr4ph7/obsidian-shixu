// Puts the extension together: dist/<uuid>/ and the zip that `gnome-extensions install` and extensions.gnome.org take.
// Needs no GNOME tools.
import {cpSync, globSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {zipSync} from 'fflate';
import {parsePo, writeMo} from './gettext.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const metadata = JSON.parse(readFileSync(join(root, 'src/metadata.json'), 'utf8'));
const dist = join(root, 'dist');
const target = join(dist, metadata.uuid);

rmSync(target, {recursive: true, force: true});
cpSync(join(root, 'src'), target, {recursive: true});

for (const file of readdirSync(join(root, 'po'))) {
    const folder = join(target, 'locale', basename(file, '.po'), 'LC_MESSAGES');
    mkdirSync(folder, {recursive: true});
    const messages = parsePo(readFileSync(join(root, 'po', file), 'utf8'));
    writeFileSync(join(folder, `${metadata['gettext-domain']}.mo`), writeMo(messages));
}

/** @type {Record<string, Uint8Array>} */
const files = {};
for (const file of globSync('**/*', {cwd: target}).sort()) {
    if (statSync(join(target, file)).isFile())
        files[file] = readFileSync(join(target, file));
}
const zip = join(dist, `${metadata.uuid}.shell-extension.zip`);
// A fixed time makes the same source give the same file
writeFileSync(zip, zipSync(files, {mtime: '2000-01-01T00:00:00'}));
console.log(`${zip}: ${Object.keys(files).length} files`);
