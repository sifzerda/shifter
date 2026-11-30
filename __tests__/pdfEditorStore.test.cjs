const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

// Exercise the real store actions with minimal substitutes for Zustand and dnd-kit.
// No renderer, npm installation or Electron runtime is required for these tests.
async function createStore() {
    const file = path.resolve(__dirname, '../src/store/usePDFEditorStore.js');
    const shared = pathToFileURL(path.resolve(__dirname, '../shared/pdfEditor.js')).href;
    const source = fs.readFileSync(file, 'utf8')
        .replace('import { create } from "zustand";', `const create = (initializer) => { let state; const set = (update) => { const next = typeof update === 'function' ? update(state) : update; if (next !== state) state = {...state, ...next}; }; state = initializer(set); return {getState: () => state}; };`)
        .replace('import { arrayMove } from "@dnd-kit/sortable";', `const arrayMove = (items, from, to) => { const next = [...items]; next.splice(to, 0, next.splice(from, 1)[0]); return next; };`)
        .replace('"../../shared/pdfEditor"', JSON.stringify(shared));
    const { default: store } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    store.getState().openDocument({ id: 'doc' }, ['p1', 'p2', 'p3'].map((id, sourceIndex) => ({ id, sourceIndex, rotation: 0 })));
    return store.getState;
}
const geometry = { left: 10, top: 800, width: 600, height: 800 };
const object = (id, pageId = 'p1', extra = {}) => ({ id, pageId, type: 'text', text: '', x: 20, y: 30, width: 100, height: 40, pdfLeft: 10, pdfTop: 800, ...extra });
const ids = (items) => items.map(item => item.id);

test('page ordering, rotation, deletion and undo/redo preserve page associations', async () => {
    const get = await createStore();
    get().addObject(object('a', 'p2'));
    get().setActivePage('p2');
    get().reorderPages('p2', 'p1');
    assert.deepEqual(ids(get().pages), ['p2', 'p1', 'p3']);
    get().rotatePage('p2', -90);
    assert.equal(get().pages[0].rotation, 270);
    get().deletePage('p2');
    assert.equal(get().activePageId, 'p1');
    assert.equal(get().objects.length, 0);
    get().undo();
    assert.equal(get().activePageId, 'p2');
    assert.equal(get().objects[0].pageId, 'p2');
    get().redo();
    assert.equal(get().objects.length, 0);
    get().deletePage('p3');
    get().deletePage('p1');
    assert.deepEqual(ids(get().pages), ['p1']);
});

test('batch highlights create one history entry and invalid pages are rejected', async () => {
    const get = await createStore();
    get().addObjects([object('a'), object('b')]);
    assert.equal(get().history.length, 1);
    get().addObject(object('bad', 'missing'));
    get().addObjects([object('c'), object('bad', 'missing')]);
    assert.deepEqual(ids(get().objects), ['a', 'b']);
    get().undo();
    assert.equal(get().objects.length, 0);
    get().redo();
    assert.equal(get().objects.length, 2);
});

test('typing is grouped, saved state ends grouping, no-op updates preserve history', async () => {
    const get = await createStore();
    get().addObject(object('a'));
    get().updateObject('a', { text: 'a' });
    get().updateObject('a', { text: 'ab' });
    get().updateObject('a', { text: 'ab' });
    assert.equal(get().history.length, 2);
    get().markSaved('saved.pdf');
    get().updateObject('a', { text: 'abc' });
    assert.equal(get().history.length, 3);
    get().undo();
    assert.equal(get().objects[0].text, 'ab');
    get().undo();
    assert.equal(get().objects[0].text, '');
    get().redo();
    assert.equal(get().objects[0].text, 'ab');
    get().updateObject('a', { x: 42 });
    assert.equal(get().future.length, 0);
});

test('clipboard and duplication reuse assets and fit proportional images to new pages', async () => {
    const get = await createStore();
    const assetId = get().addAsset({ name: 'image.png' });
    get().addObject(object('a', 'p1', { type: 'image', assetId, width: 400, height: 200, lockAspectRatio: true }));
    get().duplicateObject('a', geometry);
    assert.equal(get().objects[1].assetId, assetId);
    assert.notEqual(get().objects[1].id, 'a');
    get().cutObject('a');
    get().setActivePage('p2');
    get().pasteObject({ left: 5, top: 100, width: 100, height: 100 });
    const pasted = get().objects.at(-1);
    assert.equal(pasted.pageId, 'p2');
    assert.equal(pasted.pdfLeft, 5);
    assert.equal(pasted.pdfTop, 100);
    assert.equal(pasted.width / pasted.height, 2);
    assert.ok(pasted.x + pasted.width <= 100 && pasted.y + pasted.height <= 100);
    assert.equal(pasted.assetId, assetId);
    get().undo();
    assert.ok(get().assets[assetId]);
    get().closeDocument();
    assert.deepEqual(get().assets, {});
    assert.equal(get().clipboard, null);
});

test('layer operations respect page boundaries and no-op moves do not create history', async () => {
    const get = await createStore();
    get().addObjects([object('a'), object('b', 'p2'), object('c'), object('d')]);
    const pageOrder = () => ids(get().objects.filter(o => o.pageId === 'p1'));
    get().moveObjectLayer('a', 'forward');
    assert.deepEqual(pageOrder(), ['c', 'a', 'd']);
    get().moveObjectToEdge('a', 'front');
    assert.deepEqual(pageOrder(), ['c', 'd', 'a']);
    const length = get().history.length;
    get().moveObjectLayer('a', 'forward');
    assert.equal(get().history.length, length);
    get().moveObjectToEdge('a', 'back');
    assert.deepEqual(pageOrder(), ['a', 'c', 'd']);
});

test('busy state blocks content changes including history and page operations', async () => {
    const get = await createStore();
    get().addObject(object('a'));
    get().copyObject('a');
    for (const flag of ['setSaving', 'setLoading']) {
        get()[flag](true);
        const before = get();
        get().deletePage('p2'); get().reorderPages('p1', 'p2'); get().rotatePage('p1');
        get().addObject(object('b')); get().addObjects([object('b')]); get().updateObject('a', { x: 99 });
        get().cutObject('a'); get().pasteObject(geometry); get().duplicateObject('a', geometry); get().deleteObject('a');
        get().undo(); get().redo();
        assert.equal(get(), before);
        get()[flag](false);
    }
});

test('history is bounded, zoom is clamped and document state resets', async () => {
    const get = await createStore();
    get().addObject(object('a'));
    for (let i = 0; i < 80; i++) get().updateObject('a', { x: i });
    assert.equal(get().history.length, 50);
    get().setZoom(100);
    assert.equal(get().zoom, 3);
    get().setZoom(0);
    assert.equal(get().zoom, 0.25);
    get().zoomIn();
    assert.equal(get().zoom, 0.5);
    get().zoomOut();
    assert.equal(get().zoom, 0.25);
    get().openDocument({ id: 'new' }, [{ id: 'newpage' }]);
    assert.equal(get().activePageId, 'newpage');
    assert.equal(get().history.length, 0);
    assert.equal(get().objects.length, 0);
    assert.equal(get().dirty, false);
});
