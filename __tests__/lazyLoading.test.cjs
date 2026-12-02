const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

// Follow static local imports only; dynamic imports form intentional boundaries.
function eagerGraph(entry) {
    const visited = new Set();
    const packages = new Set();
    function visit(file) {
        if (visited.has(file)) return;
        visited.add(file);
        const source = fs.readFileSync(file, 'utf8');
        for (const [, spec] of source.matchAll(/^\s*import\s+(?:[^;]*?\s+from\s+)?["']([^"']+)["']/gm)) {
            if (!spec.startsWith('.')) { packages.add(spec); continue; }
            const target = path.resolve(path.dirname(file), spec);
            const resolved = ['', '.js', '.jsx', '.css'].map(ext => target + ext).find(f => fs.existsSync(f) && fs.statSync(f).isFile());
            if (resolved && !resolved.endsWith('.css')) visit(resolved);
        }
    }
    visit(path.join(root, entry));
    return { visited, packages };
}

test('initial renderer and quick tools do not statically import PDF.js or signature drawing', () => {
    for (const entry of ['src/App.jsx', 'src/screens/PDFToolsScreen.jsx']) {
        const { visited, packages } = eagerGraph(entry);
        assert.ok(![...packages].some(p => p.startsWith('pdfjs-dist') || p === 'signature_pad'));
        assert.ok(![...visited].some(p => /PDFEditorScreen\.jsx$|pdfEditorService\.js$|SignatureDialog\.jsx$/.test(p)));
    }
    assert.ok(eagerGraph('src/screens/PDFEditorScreen.jsx').packages.has('pdfjs-dist'));
    assert.ok(![...eagerGraph('src/App.jsx').packages].some(p => p.startsWith('@dnd-kit/')));
    assert.ok(![...eagerGraph('src/screens/PDFToolsScreen.jsx').packages].some(p => p.startsWith('@dnd-kit/')));
    assert.ok(eagerGraph('src/screens/PDFEditorScreen.jsx').packages.has('@dnd-kit/sortable'));
});

test('lightweight project snapshot retains referenced assets only', async () => {
    const { getProjectSnapshot } = await import('../src/utils/projectSnapshot.js');
    const state = { document: { id: 'doc' }, pages: [{ id: 'page' }], objects: [{ assetId: 'a' }, { assetId: 'a' }, {}], assets: { a: { id: 'a' }, b: { id: 'b' } }, activePageId: 'page' };
    assert.deepEqual(getProjectSnapshot(state), { documentId: 'doc', pages: state.pages, objects: state.objects, assets: [state.assets.a], activePageId: 'page' });
});
