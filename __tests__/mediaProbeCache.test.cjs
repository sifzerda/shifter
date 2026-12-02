const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createMediaProbeCache } = require("../electron/utils/mediaProbeCache.cjs");
const { createJob } = require("../electron/utils/cancellation.cjs");

test("probe cache reuses metadata, invalidates modified files and evicts old entries", async (t) => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), "shifter-probe-"));
    t.after(() => fs.rm(folder, { recursive: true, force: true }));
    const a = path.join(folder, "a.mp4");
    const b = path.join(folder, "b.mp4");
    await fs.writeFile(a, "a");
    await fs.writeFile(b, "b");
    let calls = 0;
    const probe = createMediaProbeCache(async (file) => { calls++; return JSON.stringify({ value: await fs.readFile(file, "utf8") }); }, { maxEntries: 1 });
    const initial = await probe(a, await fs.stat(a));
    initial.value = "mutated";
    assert.deepEqual(await probe(a), { value: "a" });
    assert.equal(calls, 1);
    await fs.writeFile(a, "changed");
    assert.deepEqual(await probe(a), { value: "changed" });
    assert.equal(calls, 2);
    await probe(b);
    await probe(a);
    assert.equal(calls, 4);
    const job = createJob();
    job.cancel();
    await assert.rejects(job.run(() => probe(a)), /cancelled/);
    assert.equal(calls, 4);
});

test("probe cache does not retain failures, oversized metadata or files modified during probing", async (t) => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), "shifter-probe-"));
    t.after(() => fs.rm(folder, { recursive: true, force: true }));
    const file = path.join(folder, "sample.mp4");
    await fs.writeFile(file, "a");
    let calls = 0;
    const probe = createMediaProbeCache(async () => {
        calls++;
        if (calls === 1) throw new Error("probe failed");
        if (calls === 2) await fs.writeFile(file, "changed");
        return calls === 4 ? JSON.stringify("x".repeat(100)) : "{}";
    }, { maxBytes: 16 });
    await assert.rejects(probe(file), /probe failed/);
    await probe(file);
    await probe(file);
    assert.equal(calls, 3);
    await fs.writeFile(file, "changed again");
    await probe(file);
    await probe(file);
    await probe(file);
    assert.equal(calls, 5);
});
