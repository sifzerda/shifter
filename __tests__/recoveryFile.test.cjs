const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createRecoveryFile } = require('../electron/pdf/editor/recoveryFile.cjs');
const pdf = Buffer.from('%PDF-1.7\nfixture');
const state = { pages: [{ id: 'p', sourceIndex: 0, rotation: 0 }], objects: [], assets: [], activePageId: 'p' };

test('recovery survives restart, preserves latest snapshot, and protects unresolved work', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-recovery-'));
    try {
        const first = createRecoveryFile(dir);
        assert.equal(await first.status(), null);
        await first.save('one', pdf, 'test.pdf', state);
        const updated = { ...state, pages: [{ ...state.pages[0], rotation: 90 }] };
        await first.save('one', pdf, 'test.pdf', updated);
        assert.equal(await first.status(), null);
        const restarted = createRecoveryFile(dir);
        assert.ok((await restarted.status()).updatedAt > 0);
        await assert.rejects(restarted.save('two', pdf, 'other.pdf', state), /previous recovery/);
        const restored = await restarted.restore('two');
        assert.deepEqual(restored.state, updated);
        assert.deepEqual(restored.bytes, pdf);
        await restarted.clear('wrong');
        await restarted.release('two');
        assert.ok(await restarted.status());
        await restarted.restore('three');
        await restarted.clear('three');
        assert.equal(await restarted.status(), null);
        assert.deepEqual(await fs.readdir(dir), []);
    } finally { await fs.rm(dir, { recursive: true, force: true }); }
});

test('recovery serializes writes and cleanup and retains previous valid copy after failure', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-recovery-'));
    try {
        const recovery = createRecoveryFile(dir);
        await recovery.save('one', pdf, 'test.pdf', state);
        await assert.rejects(recovery.save('one', pdf, 'test.pdf', { ...state, pages: [] }), /pages/);
        await recovery.release('one');
        assert.deepEqual((await recovery.restore('two')).state, state);
        await Promise.all([recovery.save('two', pdf, 'test.pdf', state), recovery.clear('two')]);
        assert.deepEqual(await fs.readdir(dir), []);
        await recovery.save('three', pdf, 'test.pdf', state);
        await recovery.release('three');
        await recovery.discard();
        assert.equal(await recovery.status(), null);
    } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
