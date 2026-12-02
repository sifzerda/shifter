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
