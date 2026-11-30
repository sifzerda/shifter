const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { createSenderValidator } = require('../electron/ipc/validateSender.cjs');

const root = path.resolve(__dirname, '..');

test('relative source imports resolve and source remains switch-free', () => {
    for (const dir of ['src', 'electron', 'shared']) {
        for (const entry of fs.readdirSync(path.join(root, dir), { recursive: true })) {
            const file = path.join(root, dir, entry);
            if (!/\.(js|jsx|cjs|mjs)$/.test(file)) continue;
            const source = fs.readFileSync(file, 'utf8');
            assert.doesNotMatch(source, /\bswitch\s*\(/, file);
            for (const match of source.matchAll(/(?:require\(\s*|import\(\s*|from\s+|import\s+)["'](\.[^"']+)["']/g)) {
                const target = path.resolve(path.dirname(file), match[1].split('?')[0]);
                assert.ok(['', '.js', '.jsx', '.cjs', '.mjs', '.css', '/index.js'].some(ext => fs.existsSync(target + ext) && fs.statSync(target + ext).isFile()), `${file}: ${match[1]}`);
            }
        }
    }
});

test('IPC validation accepts only the current window main frame', () => {
    const mainFrame = {};
    const webContents = { mainFrame };
    const window = { webContents, isDestroyed: () => false };
    const validate = createSenderValidator(() => window);
    assert.doesNotThrow(() => validate({ sender: webContents, senderFrame: mainFrame }));
    assert.throws(() => validate({ sender: {}, senderFrame: mainFrame }), /Unauthorized/);
    assert.throws(() => validate({ sender: webContents, senderFrame: {} }), /Unauthorized/);
    assert.throws(() => createSenderValidator(() => null)({}), /Unauthorized/);
    window.isDestroyed = () => true;
    assert.throws(() => validate({ sender: webContents, senderFrame: mainFrame }), /Unauthorized/);
});

test('all six PDF object types are supported by the renderer factory', async () => {
    const file = path.join(root, 'src/utils/createEditorObject.js');
    // Node does not resolve Vite's extensionless imports; adapt only the test import.
    const source = fs.readFileSync(file, 'utf8').replace('"./editorGeometry"', JSON.stringify(pathToFileURL(path.join(root, 'src/utils/editorGeometry.js')).href));
    const { createEditorObject } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    const { DEFAULT_EDITOR_SETTINGS: settings } = await import('../shared/pdfEditor.js');
    const context = { pageId: 'p1', position: { x: 10, y: 20 }, geometry: { left: 0, top: 842, width: 595, height: 842 }, settings };
    for (const type of ['text', 'check', 'cross', 'highlight', 'image', 'signature']) {
        const object = createEditorObject({ ...context, type, asset: { id: 'asset', width: 400, height: 200 } });
        assert.equal(object.type, type);
        assert.equal(object.pageId, 'p1');
        assert.ok(object.width > 0 && object.height > 0);
        if (type === 'image' || type === 'signature') {
            assert.equal(object.assetId, 'asset');
            assert.equal(object.width / object.height, 2);
        }
    }
    assert.throws(() => createEditorObject({ ...context, type: 'image' }), /Invalid image asset/);
    assert.throws(() => createEditorObject({ ...context, type: 'constructor' }), /Unsupported/);
});

test('shared image page helper retains orientation, DPI, margins and encoder choice (mocked engines)', async () => {
    const calls = [];
    const image = { autoOrient() { return this; }, png() { calls.push('png'); return this; }, flatten() { return this; }, jpeg() { calls.push('jpeg'); return this; }, async toBuffer() { return Buffer.from('mock'); } };
    const module = { exports: {} };
    const requireMock = (name) => name === 'sharp' ? () => image : name === '../utils/numbers.cjs' ? require('../electron/utils/numbers.cjs') : { rgb: (...values) => values };
    vm.runInNewContext(fs.readFileSync(path.join(root, 'electron/pdf/addImagePage.cjs'), 'utf8'), { require: requireMock, module });
    const pdf = {
        async embedPng() { return { width: 400, height: 200 }; },
        async embedJpg() { return { width: 400, height: 200 }; },
        addPage(size) { calls.push(Array.from(size)); return { drawRectangle() {}, drawImage(_img, options) { calls.push({ ...options }); } }; },
    };
    await module.exports.addImagePage(pdf, 'test.png', { pageSize: 'A4', orientation: 'auto', margin: 0 });
    assert.equal(calls[0], 'png');
    assert.deepEqual(calls[1], [841.89, 595.28]);
    assert.equal(calls[2].width / calls[2].height, 2);
    calls.length = 0;
    await module.exports.addImagePage(pdf, 'test.png', { pageSize: 'image', imageDpi: 100, margin: 0, lossless: false });
    assert.equal(calls[0], 'jpeg');
    assert.deepEqual(calls[1], [288, 144]);
    assert.equal(calls[2].x, 0);
    assert.equal(calls[2].y, 0);
});
