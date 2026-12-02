const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const MAX_ENTRIES = 30;
const MAX_BYTES = 20 * 1024 * 1024;
const MAX_IMAGE = 5 * 1024 * 1024;
const PREFIX = 'data:image/png;base64,';

function cleanName(name) {
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
        throw new Error('Enter a signature name of 1–80 characters.');
    }
    return name.trim();
}

async function normalizeAsset(asset) {
    if (typeof asset?.dataUrl !== 'string' || !asset.dataUrl.startsWith(PREFIX) ||
        asset.dataUrl.length > PREFIX.length + Math.ceil(MAX_IMAGE / 3) * 4) {
        throw new Error('Saved signatures must be PNG images under 5 MB.');
    }
    const bytes = Buffer.from(asset.dataUrl.slice(PREFIX.length), 'base64');
    if (bytes.length > MAX_IMAGE || bytes.length === 0) throw new Error('Invalid signature image.');
    const sharp = require('sharp');
    const image = sharp(bytes, { limitInputPixels: 16_777_216, failOn: 'error' });
    const metadata = await image.metadata();
    if (metadata.format !== 'png') throw new Error('Invalid PNG signature.');
    const { data, info } = await image.resize(2048, 2048, { fit: 'inside', withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    if (data.length > MAX_IMAGE) throw new Error('Saved signature exceeds 5 MB.');
    return { name: 'signature.png', width: info.width, height: info.height, size: data.length,
        mimeType: 'image/png', dataUrl: PREFIX + data.toString('base64') };
}

function createSignatureLibrary(directory, prepare = normalizeAsset) {
    const file = path.join(directory, 'signatures.json');
    let queue = Promise.resolve();
    const run = (task) => {
        const result = queue.then(task);
        queue = result.catch(() => {});
        return result;
    };
    async function read() {
        try {
            if ((await fs.stat(file)).size > MAX_BYTES) throw new Error('Signature library exceeds its size limit.');
            const state = JSON.parse(await fs.readFile(file, 'utf8'));
            if (state.version !== 1 || !Array.isArray(state.entries) || state.entries.length > MAX_ENTRIES) {
                throw new Error('Invalid signature library.');
            }
            return state;
        } catch (error) {
            if (error.code === 'ENOENT') return { version: 1, entries: [] };
            throw error;
        }
    }
    async function write(state) {
        const data = JSON.stringify(state);
        if (Buffer.byteLength(data) > MAX_BYTES) throw new Error('Signature library is full. Delete an unused signature.');
        await fs.mkdir(directory, { recursive: true });
        const temp = `${file}.${randomUUID()}.tmp`;
        try {
            await fs.writeFile(temp, data, { flag: 'wx', mode: 0o600 });
            await fs.rename(temp, file);
        } finally {
            await fs.unlink(temp).catch(() => {});
        }
        return state.entries;
    }
    return {
        list: () => run(async () => (await read()).entries),
        save: (request) => run(async () => {
            const name = cleanName(request?.name);
            const kind = request?.kind;
            if (!['signature', 'initials'].includes(kind)) throw new Error('Invalid signature type.');
            const state = await read();
            if (state.entries.length >= MAX_ENTRIES) throw new Error('Signature library has reached 30 entries.');
            const asset = await prepare(request.asset);
            state.entries.unshift({ id: randomUUID(), name, kind, asset, lastUsed: Date.now() });
            return write(state);
        }),
        update: (request) => run(async () => {
            const state = await read();
            const index = state.entries.findIndex(entry => entry.id === request?.id);
            if (index < 0) throw new Error('Saved signature not found.');
            const entry = state.entries[index];
            if (request.action === 'rename') entry.name = cleanName(request.name);
            else if (request.action === 'delete') state.entries.splice(index, 1);
            else if (request.action === 'use') {
                entry.lastUsed = Date.now();
                state.entries.splice(index, 1);
                state.entries.unshift(entry);
            } else throw new Error('Invalid signature library action.');
            return write(state);
        }),
    };
}

module.exports = { createSignatureLibrary };
