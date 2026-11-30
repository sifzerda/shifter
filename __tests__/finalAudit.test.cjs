const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

test('preload invoke channels match main-process registrations', () => {
    const preload = read('electron/preload.cjs');
    const sources = ['electron/main.cjs', ...['conversionHandlers', 'pdfHandlers', 'pdfEditorHandlers'].map(n => `electron/ipc/${n}.cjs`)].map(read).join('\n');
    const registered = [...sources.matchAll(/\bhandle\(\s*"([^"]+)"/g)].map(m => m[1]);
    for (const m of sources.matchAll(/registerOutputHandlers\(handle,\s*\w+,\s*"([^"]+)",\s*"([^"]+)"/g)) registered.push(m[1], m[2]);
    const invoked = [...preload.matchAll(/ipcRenderer\.invoke\("([^"]+)"/g)].map(m => m[1]);
    assert.ok(invoked.length > 0);
    assert.equal(new Set(registered).size, registered.length);
    assert.deepEqual(invoked.sort(), registered.sort());
});

test('preload progress listeners remove only their own listener', () => {
    let api;
    const listeners = new Map();
    const ipcRenderer = {
        on(channel, fn) { if (!listeners.has(channel)) listeners.set(channel, new Set()); listeners.get(channel).add(fn); },
        removeListener(channel, fn) { listeners.get(channel).delete(fn); },
    };
    vm.runInNewContext(read('electron/preload.cjs'), { require: () => ({ ipcRenderer, contextBridge: { exposeInMainWorld(name, value) { assert.equal(name, 'electronAPI'); api = value; } } }) });
    const received = [];
    const stop = api.onPDFProgress(value => received.push(value));
    api.onPDFProgress(value => received.push(value * 2));
    for (const fn of listeners.get('pdf:progress')) fn({}, 3);
    stop();
    for (const fn of listeners.get('pdf:progress')) fn({}, 4);
    assert.deepEqual(received, [3, 6, 8]);
});

function editorHarness() {
    let state = { document: null, isLoading: false, isSaving: false };
    Object.assign(state, {
        setLoading(value) { state.isLoading = value; }, setError(value) { state.error = value; },
        openDocument(document) { state.document = document; }, closeDocument() { state.document = null; state.error = null; },
    });
    const tasks = [], closed = [];
    let id = 0;
    const bridge = {
        async openPDFEditorDocument() { return { id: String(++id), data: [], name: 'test.pdf' }; },
        async closePDFEditorDocument(id) { closed.push(id); },
    };
    const getDocument = () => {
        const task = { promise: Promise.resolve({ numPages: 1 }), async destroy() {} };
        tasks.push(task); return task;
    };
    const source = read('src/services/pdfEditorService.js').replace(/^import .*;\r?$/gm, '').replace(/export /g, '');
    const context = { getDocument, GlobalWorkerOptions: {}, workerUrl: '', usePDFEditorStore: { getState: () => state }, window: { electronAPI: bridge }, crypto: require('node:crypto') };
    vm.runInNewContext(source, context);
    return { state, tasks, closed, bridge, ...context };
}

test('failed old PDF cleanup does not invalidate replacement document', async () => {
    const h = editorHarness();
    await h.openPDFDocument();
    h.tasks[0].destroy = async () => { throw new Error('cleanup failed'); };
    await h.openPDFDocument();
    assert.equal(h.state.document.id, '2');
    assert.equal(h.getCurrentPDF(), await h.tasks[1].promise);
    assert.deepEqual(h.closed, ['1']);
    assert.equal(h.state.isLoading, false);
    assert.match(h.state.error, /cleanup failed/);
});

test('closing PDF clears stale editor state even when worker cleanup fails', async () => {
    const h = editorHarness();
    await h.openPDFDocument();
    h.tasks[0].destroy = async () => { throw new Error('cleanup failed'); };
    await h.closePDFDocument();
    assert.equal(h.state.document, null);
    assert.equal(h.getCurrentPDF(), null);
    assert.equal(h.state.isLoading, false);
    assert.deepEqual(h.closed, ['1']);
    assert.match(h.state.error, /cleanup failed/);
});
