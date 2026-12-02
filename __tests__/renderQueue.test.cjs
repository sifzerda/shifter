const { test } = require('node:test');
const assert = require('node:assert/strict');
const tick = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

test('render queue limits concurrency and prioritises the active page', async () => {
    const { createRenderQueue } = await import('../src/utils/renderQueue.js');
    const enqueue = createRenderQueue(2);
    const gate = deferred();
    const order = [];
    const first = enqueue(async () => { order.push('first'); await gate.promise; });
    const second = enqueue(async () => { order.push('second'); await gate.promise; });
    const thumbnail = enqueue(() => order.push('thumbnail'));
    const page = enqueue(() => order.push('page'), { priority: true });
    await tick();
    assert.deepEqual(order, ['first', 'second']);
    gate.resolve();
    await Promise.all([first, second, thumbnail, page]);
    assert.deepEqual(order, ['first', 'second', 'page', 'thumbnail']);
});

test('cancelled queued renders never run and failures release queue slots', async () => {
    const { createRenderQueue } = await import('../src/utils/renderQueue.js');
    const enqueue = createRenderQueue(1);
    const gate = deferred();
    const first = enqueue(() => gate.promise);
    const controller = new AbortController();
    const cancelled = enqueue(() => assert.fail('cancelled render ran'), { signal: controller.signal });
    controller.abort();
    await cancelled;
    const failed = enqueue(() => { throw new Error('render failure'); });
    const failure = assert.rejects(failed, /render failure/);
    const next = enqueue(() => 42);
    gate.resolve();
    await first;
    await failure;
    assert.equal(await next, 42);
});
