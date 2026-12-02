const fs = require("node:fs/promises");
const path = require("node:path");
const { checkCancelled } = require("./cancellation.cjs");

function fingerprint(stats) {
    return [stats.dev, stats.ino, stats.size, stats.mtimeMs, stats.ctimeMs].join(":");
}

function createMediaProbeCache(read, { maxEntries = 16, maxBytes = 128 * 1024 } = {}) {
    const entries = new Map();

    return async function probe(inputPath, stats) {
        checkCancelled();
        const key = path.resolve(inputPath);
        const before = stats || await fs.stat(key);
        checkCancelled();
        const version = fingerprint(before);
        const cached = entries.get(key);
        if (cached?.version === version) {
            entries.delete(key);
            entries.set(key, cached);
            return JSON.parse(cached.json);
        }
        entries.delete(key);
        const json = await read(key);
        checkCancelled();
        const metadata = JSON.parse(json);
        if (Buffer.byteLength(json) <= maxBytes && maxEntries > 0) {
            const after = await fs.stat(key).catch(() => null);
            checkCancelled();
            if (after && fingerprint(after) === version) {
                entries.set(key, { version, json });
                while (entries.size > maxEntries) entries.delete(entries.keys().next().value);
            }
        }
        return metadata;
    };
}

module.exports = { createMediaProbeCache };
