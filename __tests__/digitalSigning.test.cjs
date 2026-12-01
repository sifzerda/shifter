const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { validateSigningRequest, readLimited, writeNewFile } = require('../electron/pdf/editor/digitalSigning.cjs');

test('signing request validates credentials and reason without changing password', () => {
    assert.deepEqual(validateSigningRequest({ password: ' secret ', reason: 'Approval' }), { password: ' secret ', reason: 'Approval', certification: 0 });
    assert.throws(() => validateSigningRequest({ password: 123 }));
    assert.throws(() => validateSigningRequest({ password: '', reason: 'x'.repeat(201) }));
});

test('signing file helpers enforce size and refuse overwrites', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-sign-'));
    try {
        const target = path.join(dir, 'signed.pdf');
        await writeNewFile(target, Buffer.from('test'));
        await assert.rejects(writeNewFile(target, Buffer.from('replacement')), { code: 'EEXIST' });
        assert.equal((await readLimited(target, 4)).toString(), 'test');
        await assert.rejects(readLimited(target, 3), /limit/);
    } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
