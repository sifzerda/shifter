const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateAppearance, getAppearancePlacement } = require('../electron/pdf/editor/signatureAppearance.cjs');
const { validateSigningRequest } = require('../electron/pdf/editor/digitalSigning.cjs');

test('visible signing validates settings and survives IPC request validation', () => {
    const appearance = { page: 2, corner: 'top-right', label: 'Example' };
    assert.deepEqual(validateSigningRequest(validateSigningRequest({ password: '', appearance })).appearance, appearance);
    assert.equal(validateAppearance(undefined), null);
    for (const invalid of [{ ...appearance, page: 0 }, { ...appearance, corner: 'center' }, { ...appearance, label: 'é' }]) assert.throws(() => validateAppearance(invalid));
});

test('visible signature placement respects crop origin and rejects unsupported pages', () => {
    const page = { getCropBox: () => ({ x: 10, y: 20, width: 600, height: 800 }), getRotation: () => ({ angle: 0 }) };
    const pdf = { getPages: () => [page] };
    assert.deepEqual(getAppearancePlacement(pdf, { page: 1, corner: 'top-right' }).rect, [298, 718, 598, 808]);
    assert.deepEqual(getAppearancePlacement(pdf, { page: 1, corner: 'bottom-left' }).rect, [22, 32, 322, 122]);
    assert.throws(() => getAppearancePlacement(pdf, { page: 2 }), /exist/);
    page.getRotation = () => ({ angle: 90 });
    assert.throws(() => getAppearancePlacement(pdf, { page: 1 }), /unrotated/);
});
