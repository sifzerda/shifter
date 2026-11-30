function assertFontCoverage(font, text, family) {
    const supported = new Set(font.getCharacterSet());
    const missing = new Set();
    for (const character of text) {
        if (/[\r\n\t]/.test(character)) continue;
        if (!supported.has(character.codePointAt(0))) missing.add(character);
    }
    if (missing.size) {
        const codes = [...missing].slice(0, 8).map(c => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
        throw new Error(`Font ${family || "Helvetica"} cannot export: ${codes.join(", ")}. Choose a compatible font.`);
    }
}
module.exports = { assertFontCoverage };
