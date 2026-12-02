const { test } = require("node:test");
const assert = require("node:assert/strict");

test("file and batch estimates use measured progress and successful durations", async () => {
    const { createConversionTiming } = await import("../src/utils/conversionTiming.js");
    let now = 0;
    const timing = createConversionTiming(3, () => now);
    timing.start();
    assert.equal(timing.snapshot().remaining, null);
    now = 10000;
    timing.report(50);
    assert.equal(timing.snapshot().fileRemaining, 10);
    assert.equal(timing.snapshot().remaining, null);
    now = 20000;
    timing.finish(true);
    assert.equal(timing.snapshot().remaining, 40);
    timing.start();
    now = 25000;
    timing.report(25);
    assert.equal(timing.snapshot().remaining, 35);
});

test("paused time is excluded and failed jobs do not train the estimate", async () => {
    const { createConversionTiming } = await import("../src/utils/conversionTiming.js");
    let now = 0;
    const timing = createConversionTiming(2, () => now);
    timing.start();
    now = 5000;
    timing.finish(false);
    now = 65000;
    assert.equal(timing.snapshot().elapsed, 5);
    assert.equal(timing.snapshot().remaining, null);
    timing.start();
    now = 75000;
    timing.finish(true);
    assert.equal(timing.snapshot().elapsed, 15);
    assert.equal(timing.snapshot().remaining, 0);
    assert.equal(timing.snapshot().percent, 100);
});

test("unknown or early progress does not produce misleading estimates", async () => {
    const { createConversionTiming } = await import("../src/utils/conversionTiming.js");
    let now = 0;
    const timing = createConversionTiming(1, () => now);
    timing.start();
    timing.report(50);
    assert.equal(timing.snapshot().fileRemaining, null);
    now = 3000;
    timing.report(10);
    timing.report(NaN);
    assert.equal(timing.snapshot().fileRemaining, 3);
});
