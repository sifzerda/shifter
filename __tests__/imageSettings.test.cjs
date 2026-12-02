const { test } = require("node:test");
const assert = require("node:assert/strict");
const { resolveImageSettings } = require("../electron/utils/imageSettings.cjs");

test("image preservation overrides stale manual encoding settings without mutating them", () => {
    const manual = { width: 300, height: 200, quality: 40, preserveMetadata: false, preserveTransparency: false, preserveAnimation: false, lossless: false, pdfMargin: 15 };
    const resolved = resolveImageSettings(manual);
    assert.equal(resolved.width, undefined);
    assert.equal(resolved.height, undefined);
    assert.equal(resolved.quality, 100);
    for (const key of ["maintainAspectRatio", "preserveMetadata", "preserveTransparency", "preserveAnimation", "lossless"]) assert.equal(resolved[key], true);
    assert.equal(resolved.pdfMargin, 15);
    assert.equal(manual.width, 300);
    assert.deepEqual(resolveImageSettings({ ...manual, preserveExistingSettings: false }), { ...manual, preserveExistingSettings: false });
});
