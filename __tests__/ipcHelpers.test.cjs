const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');

async function setup() {
    const handlers = new Map();
    const calls = [];
    const frame = {};
    const sender = { mainFrame: frame, isDestroyed: () => false, send: (...args) => calls.push(args) };
    const window = { webContents: sender, isDestroyed: () => false };
    const event = { sender, senderFrame: frame };
    let result = { canceled: true };
    let openError = '';
    const electron = {
        ipcMain: { handle: (channel, handler) => handlers.set(channel, handler) },
        dialog: { showOpenDialog: async (...args) => { calls.push(args); return result; } },
        shell: { openPath: async (file) => { calls.push(['open', file]); return openError; }, showItemInFolder: (file) => calls.push(['show', file]) },
    };
    const module = { exports: {} };
    const source = await fs.readFile(path.join(__dirname, '../electron/ipc/ipcHelpers.cjs'), 'utf8');
    vm.runInNewContext(source, { module, require: (name) => name === 'electron' ? electron : name === './validateSender.cjs' ? require('../electron/ipc/validateSender.cjs') : require(name) });
    return { ...module.exports, handlers, calls, window, event, setResult: (value) => { result = value; }, setOpenError: (value) => { openError = value; } };
}

test('IPC registrar validates sender before calling handler and forwards arguments', async () => {
    const h = await setup();
    h.createHandlerRegistrar(() => h.window)('test', (event, value) => { assert.equal(event, h.event); return value; });
    const handler = h.handlers.get('test');
    assert.equal(handler(h.event, 42), 42);
    assert.throws(() => handler({ ...h.event, senderFrame: {} }, 42), /Unauthorized/);
});

test('output handlers restrict access to their own authorized paths and propagate shell errors', async () => {
    const h = await setup();
    const file = path.resolve('test.pdf');
    const handle = h.createHandlerRegistrar(() => h.window);
    h.registerOutputHandlers(handle, new Set([file]), 'open', 'show', 'Not authorized');
    await h.handlers.get('open')(h.event, file);
    h.handlers.get('show')(h.event, file);
    assert.deepEqual(h.calls, [['open', file], ['show', file]]);
    await assert.rejects(h.handlers.get('open')(h.event, 'other.pdf'), /Not authorized/);
    assert.throws(() => h.handlers.get('show')(h.event, 'other.pdf'), /Not authorized/);
    h.setOpenError('Cannot open');
    await assert.rejects(h.handlers.get('open')(h.event, file), /Cannot open/);
});

test('native picker helpers preserve cancellation and selection options', async () => {
    const h = await setup();
    assert.equal((await h.pickFiles(h.window, { name: 'PDF', extensions: ['pdf'] })).length, 0);
    assert.equal(await h.pickFolder(h.window), null);
    h.setResult({ canceled: false, filePaths: ['a.pdf', 'b.pdf'] });
    const files = await h.pickFiles(h.window, { title: 'Pick', name: 'PDF', extensions: ['pdf'], multiple: true });
    assert.deepEqual(files, ['a.pdf', 'b.pdf']);
    assert.equal(h.calls.at(-1)[1].properties.join(','), 'openFile,multiSelections');
    assert.equal(await h.pickFolder(h.window, 'Folder'), 'a.pdf');
    assert.equal(h.calls.at(-1)[1].properties.join(','), 'openDirectory,createDirectory');
});

test('file descriptions only include regular files', async () => {
    const h = await setup();
    const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-ipc-'));
    try {
        const file = path.join(folder, 'test.pdf');
        await fs.writeFile(file, 'abc');
        assert.deepEqual({ ...await h.describeFile(file) }, { path: file, name: 'test.pdf', size: 3 });
        assert.equal(await h.describeFile(folder), null);
    } finally { await fs.rm(folder, { recursive: true, force: true }); }
});

test('progress reporter preserves payload shapes and skips destroyed senders', async () => {
    const h = await setup();
    h.progressReporter(h.event, 'pdf:progress')(25);
    h.progressReporter(h.event, 'conversion:progress', (progress) => ({ jobId: 'j', progress }))(50);
    h.event.sender.isDestroyed = () => true;
    h.progressReporter(h.event, 'pdf:progress')(100);
    assert.deepEqual(h.calls, [['pdf:progress', 25], ['conversion:progress', { jobId: 'j', progress: 50 }]]);
});


test('progress reporter suppresses duplicate numeric progress within a job only', async () => {
    const h = await setup();
    const report = h.progressReporter(h.event, 'progress');
    report(10);
    report(10);
    report(20);
    h.progressReporter(h.event, 'progress')(20);
    assert.deepEqual(h.calls, [['progress', 10], ['progress', 20], ['progress', 20]]);
});
