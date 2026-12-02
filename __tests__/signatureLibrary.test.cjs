const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createSignatureLibrary } = require('../electron/pdf/editor/signatureLibrary.cjs');

test('signature library persists, renames, orders by recent use and deletes', async t => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-signatures-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const asset = { dataUrl: 'test-image', width: 40, height: 20 };
    const prepare = async value => value;
    const library = createSignatureLibrary(directory, prepare);
    assert.deepEqual(await library.list(), []);
    const [first] = await library.save({ name: 'Personal', kind: 'signature', asset });
    const [second] = await library.save({ name: 'Initials', kind: 'initials', asset });
    const reopened = createSignatureLibrary(directory, prepare);
    assert.equal((await reopened.list()).length, 2);
    await reopened.update({ id: first.id, action: 'rename', name: 'Renamed' });
    const [recent] = await reopened.update({ id: first.id, action: 'use' });
    assert.equal(recent.name, 'Renamed');
    assert.equal(recent.id, first.id);
    assert.deepEqual(await reopened.update({ id: second.id, action: 'delete' }), [recent]);
    assert.deepEqual(recent.asset, asset);
});

test('signature library serializes concurrent writes and recovers after rejected requests', async t => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-signatures-'));
    t.after(() => fs.rm(directory, { recursive: true, force: true }));
    const library = createSignatureLibrary(directory, async asset => asset);
    await assert.rejects(library.save({ name: '', kind: 'signature' }), /name/);
    await assert.rejects(library.update({ id: 'missing', action: 'delete' }), /not found/);
    await Promise.all(Array.from({ length: 8 }, (_, i) => library.save({ name: String(i), kind: 'signature', asset: {} })));
    assert.equal((await library.list()).length, 8);
});
