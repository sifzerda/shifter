const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

// Exercise the actual store initializer without needing renderer dependencies.
async function createStoreHarness() {
    const formats = await import('../shared/formats.js');
    const { getConversionOutput } = await import('../src/utils/conversionResult.js');
    let state;
    let updates = 0;
    function create(initializer) {
        state = initializer((update) => {
            const next = typeof update === 'function' ? update(state) : update;
            if (Object.is(next, state)) return;
            state = { ...state, ...next };
            updates++;
        });
        return { getState: () => state };
    }
    const source = fs.readFileSync(path.join(__dirname, '../src/store/useConverterStore.js'), 'utf8').replace(/^import .*;\r?$/gm, '').replace(/^export default .*;\r?$/gm, '').replace(/^export const /gm, 'const ');
    vm.runInNewContext(source, { create, crypto, getConversionOutput, ...formats });
    return { state: () => state, updates: () => updates };
}

test('duplicate or unsupported imports retain the existing queue without publishing state', async () => {
    const h = await createStoreHarness();
    const file = { path: '/tmp/one.png', name: 'one.png', extension: 'png' };
    h.state().addFiles([file]);
    const original = h.state();
    const updates = h.updates();
    h.state().addFiles([file, { path: '/tmp/unsupported.exe', extension: 'exe' }]);
    assert.equal(h.state(), original);
    assert.equal(h.updates(), updates);
    assert.equal(h.state().files.length, 1);
});

test('queue updates skip unchanged values and preserve unrelated row references', async () => {
    const h = await createStoreHarness();
    h.state().addFiles([{ path: '/tmp/one.png', extension: 'png' }, { path: '/tmp/two.png', extension: 'png' }]);
    const original = h.state();
    const [first, second] = original.files;
    h.state().updateFile(first.id, { progress: 0 });
    h.state().updateFile('missing', { progress: 10 });
    assert.equal(h.state(), original);
    h.state().updateFile(first.id, { progress: 10 });
    assert.notEqual(h.state().files, original.files);
    assert.notEqual(h.state().files[0], first);
    assert.equal(h.state().files[0].progress, 10);
    assert.equal(h.state().files[1], second);
    assert.equal(first.progress, 0);
});
