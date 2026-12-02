const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createJob, execCancelable, checkCancelled } = require("../electron/utils/cancellation.cjs");
const { withReservedOutput } = require("../electron/utils/outputPath.cjs");

test("cancellation terminates a native child, cleans its reserved output, and leaves other jobs and existing files alone", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "shifter-cancel-"));
    const existing = path.join(dir, "track.wav");
    await fs.writeFile(existing, "existing");
    const job = createJob();
    let started;
    const ready = new Promise(resolve => { started = resolve; });
    let timer;
    try {
        const conversion = job.run(() => withReservedOutput("track.mp3", dir, "wav", async output => {
            await fs.writeFile(output, "partial");
            const child = execCancelable(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { windowsHide: true });
            started();
            await child;
        }));
        const rejection = assert.rejects(conversion, /Conversion cancelled/);
        await ready;
        timer = setTimeout(() => job.cancel(), 50);
        await rejection;
        assert.deepEqual(await fs.readdir(dir), ["track.wav"]);
        assert.equal(await fs.readFile(existing, "utf8"), "existing");
        assert.equal(job.cancel(), false);
        const next = createJob();
        const output = await next.run(() => withReservedOutput("track.mp3", dir, "wav", async file => {
            await fs.writeFile(file, "complete");
            return file;
        }));
        assert.equal(await fs.readFile(output, "utf8"), "complete");
        assert.equal(next.cancel(), false);
    } finally {
        clearTimeout(timer);
        job.cancel();
        await fs.rm(dir, { recursive: true, force: true });
    }
});

test("a cancelled job cannot launch another child and successful native commands return their output", async () => {
    const job = createJob();
    assert.equal(job.cancel(), true);
    assert.throws(() => job.run(checkCancelled), /Conversion cancelled/);
    assert.throws(() => job.run(() => execCancelable(process.execPath, ["-v"], {})), /Conversion cancelled/);
    const result = await execCancelable(process.execPath, ["-e", "console.log('ok')"], { encoding: "utf8" });
    assert.equal(result.stdout.trim(), "ok");
});
