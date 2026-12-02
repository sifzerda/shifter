const { test } = require("node:test");
const assert = require("node:assert/strict");

test("batch stop targets the current job and blocks subsequent scheduling immediately", async () => {
    const { createConversionBatch } = await import("../src/utils/conversionBatch.js");
    const calls = [];
    let finish;
    const batch = createConversionBatch((id) => { calls.push(id); return new Promise((resolve) => { finish = resolve; }); });
    batch.setActive({ id: "video-2", category: "video" });
    const stopping = batch.stop();
    assert.equal(batch.stopped, true);
    assert.deepEqual(calls, ["video-2"]);
    assert.equal(await batch.stop(), false);
    finish(true);
    assert.equal(await stopping, true);
    assert.equal(createConversionBatch(() => true).stopped, false);
});

test("unsupported active jobs finish and rejected IPC still stops the batch", async () => {
    const { createConversionBatch } = await import("../src/utils/conversionBatch.js");
    const batch = createConversionBatch(() => { throw new Error("unexpected cancellation"); });
    batch.setActive({ id: "image-1", category: "image" });
    assert.equal(await batch.stop(), false);
    assert.equal(batch.stopped, true);
    const failing = createConversionBatch(async () => { throw new Error("IPC failure"); });
    failing.setActive({ id: "audio-1", category: "audio" });
    await assert.rejects(failing.stop(), /IPC failure/);
    assert.equal(failing.stopped, true);
});

test("pause waits between files and resume releases the queue without cancelling", async () => {
    const { createConversionBatch } = await import("../src/utils/conversionBatch.js");
    const batch = createConversionBatch(() => assert.fail("must not cancel"));
    batch.setActive({ id: "video-1", category: "video" });
    assert.equal(batch.pause(), true);
    assert.equal(batch.pause(), false);
    batch.setActive(null);
    let ready = false;
    const waiting = batch.waitUntilReady().then((result) => { ready = result; });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(ready, false);
    assert.equal(batch.resume(), true);
    await waiting;
    assert.equal(ready, true);
    assert.equal(batch.resume(), false);
});

test("stopping a paused queue releases its waiter without starting another job", async () => {
    const { createConversionBatch } = await import("../src/utils/conversionBatch.js");
    const batch = createConversionBatch(() => assert.fail("no active job"));
    batch.pause();
    const waiting = batch.waitUntilReady();
    await batch.stop();
    assert.equal(await waiting, false);
    assert.equal(batch.paused, false);
    assert.equal(batch.resume(), false);
    assert.equal(batch.pause(), false);
});

test("rapid resume and pause does not let a waiting queue escape", async () => {
    const { createConversionBatch } = await import("../src/utils/conversionBatch.js");
    const batch = createConversionBatch(() => true);
    batch.pause();
    const waiting = batch.waitUntilReady();
    batch.resume();
    batch.pause();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(batch.paused, true);
    batch.resume();
    assert.equal(await waiting, true);
});
