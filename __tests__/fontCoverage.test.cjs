const { test } = require("node:test");
const assert = require("node:assert/strict");
const { assertFontCoverage } = require("../electron/pdf/editor/fontCoverage.cjs");
const font = { getCharacterSet: () => [..."AéΩЖ "].map(c => c.codePointAt(0)) };
test("font coverage accepts supported Unicode and layout whitespace", () => {
    assert.doesNotThrow(() => assertFontCoverage(font, "Aé ΩЖ\n\t\r", "Noto Sans"));
});
test("font coverage reports unsupported supplementary code points", () => {
    assert.throws(() => assertFontCoverage(font, "A😀", "Noto Sans"), /U\+1F600/);
});
