const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { encodeProject, readProject } = require('./projectFile.cjs');

// One recovery slot; all operations are serialized, including deletion.
function createRecoveryFile(directory) {
    const file = path.join(directory, 'recovery.shifter');
    let owner = null;
    let tail = Promise.resolve();
    const run = action => {
        const result = tail.then(action);
        tail = result.catch(() => {});
        return result;
    };
    async function info() {
        try {
            const stat = await fs.lstat(file);
            if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Invalid recovery file.');
            return { updatedAt: stat.mtimeMs };
        } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    }
    async function remove() {
        await fs.unlink(file).catch(error => { if (error.code !== 'ENOENT') throw error; });
        owner = null;
    }
    return {
        status: () => run(async () => owner ? null : info()),
        save: (id, bytes, name, state) => run(async () => {
            if (owner !== id && await info()) throw new Error('Resolve the previous recovery file before autosaving.');
            const text = encodeProject(bytes, name, state);
            if (Buffer.byteLength(text) > 250 * 1024 * 1024) throw new Error('Recovery exceeds the project size limit.');
            await fs.mkdir(directory, { recursive: true, mode: 0o700 });
            const temporary = path.join(directory, `${randomUUID()}.tmp`);
            const handle = await fs.open(temporary, 'wx', 0o600);
            try {
                await handle.writeFile(text, 'utf8');
                await handle.sync();
                await handle.close();
                await fs.rename(temporary, file);
                owner = id;
            } finally {
                await handle.close().catch(() => {});
                await fs.unlink(temporary).catch(() => {});
            }
        }),
        restore: id => run(async () => {
            if (owner || !await info()) return null;
            const project = await readProject(file);
            owner = id;
            return project;
        }),
        release: id => run(async () => { if (owner === id) owner = null; }),
        clear: id => run(async () => { if (owner === id) await remove(); }),
        discard: () => run(async () => { if (!owner) await remove(); }),
    };
}
module.exports = { createRecoveryFile };
