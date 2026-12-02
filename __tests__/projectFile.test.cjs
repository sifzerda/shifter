const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { encodeProject, decodeProject, writeProject, readProject } = require('../electron/pdf/editor/projectFile.cjs');

const pdf = Buffer.from('%PDF-1.7\nfixture'); // serialization fixture, not a renderable PDF
const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF2sAAAAASUVORK5CYII=';
function fixture() {
    const pages = [{id:'p2',sourceIndex:1,rotation:90},{id:'p1',sourceIndex:0,rotation:0}];
    const base = {pageId:'p2',x:10,y:20,pdfLeft:0,pdfTop:842,width:30,height:40,rotation:45,opacity:1};
    const objects = ['text','check','cross','highlight','image','signature'].map((type,i) => ({...base,id:`o${i}`,type,...(type==='text'?{text:'Καλημέρα — café',fontFamily:'Noto Sans',bold:true}:{}),...(['image','signature'].includes(type)?{assetId:'a1'}:{})}));
    const assets = [{id:'a1',width:1,height:1,name:'project-image.png',mimeType:'image/png',dataUrl:`data:image/png;base64,${png}`}];
    return {pages,objects,assets,activePageId:'p1'};
}

test('project round trip retains source bytes, page order and every editing object', () => {
    const state = fixture();
    const result = decodeProject(encodeProject(pdf,'source.pdf',state));
    assert.deepEqual(result.bytes,pdf);
    assert.equal(result.name,'source.pdf');
    assert.deepEqual(result.state,state);
});

test('project validation rejects unknown versions, missing assets and invalid geometry', () => {
    const raw = JSON.parse(encodeProject(pdf,'source.pdf',fixture()));
    assert.throws(()=>decodeProject(JSON.stringify({...raw,version:2})),/version/);
    assert.throws(()=>decodeProject(JSON.stringify({...raw,assets:[]})),/Missing project image/);
    assert.throws(()=>encodeProject(pdf,'source.pdf',{...fixture(),pages:[]}),/pages/);
    raw.objects[0].width = -1;
    assert.throws(()=>decodeProject(JSON.stringify(raw)),/geometry/);
    assert.throws(()=>encodeProject(Buffer.from('invalid'),'source.pdf',fixture()),/source PDF/);
});

test('project validation rejects invalid image headers and unsafe identifiers', () => {
    const state = fixture();
    state.assets[0].width = 4096;
    assert.throws(()=>encodeProject(pdf,'source.pdf',state),/PNG dimensions/);
    const unsafe = fixture(); unsafe.pages[0].id = '__proto__';
    assert.throws(()=>encodeProject(pdf,'source.pdf',unsafe),/Invalid project page/);
});

test('project file round trip refuses to overwrite existing files', async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(),'shifter-project-'));
    try {
        const file = path.join(folder,'sample.shifter');
        await writeProject(file,pdf,'source.pdf',fixture());
        const original = await fs.readFile(file);
        await assert.rejects(writeProject(file,pdf,'different.pdf',fixture()),{code:'EEXIST'});
        assert.deepEqual(await fs.readFile(file),original);
        assert.deepEqual((await readProject(file)).state,fixture());
    } finally { await fs.rm(folder,{recursive:true,force:true}); }
});

test('project replacement is atomic and rejects stale revisions', async () => {
    const { replaceProject } = require('../electron/pdf/editor/projectFile.cjs');
    const folder = await fs.mkdtemp(path.join(os.tmpdir(),'shifter-replace-'));
    try {
        const file = path.join(folder,'sample.shifter');
        const first = await writeProject(file,pdf,'source.pdf',fixture());
        const state = fixture(); state.objects[0].text = 'Updated';
        const next = await replaceProject(file,pdf,'source.pdf',state,first.fingerprint);
        assert.notEqual(next.fingerprint,first.fingerprint);
        assert.equal((await readProject(file)).state.objects[0].text,'Updated');
        await assert.rejects(replaceProject(file,pdf,'source.pdf',fixture(),first.fingerprint),/outside Shifter/);
        await assert.rejects(replaceProject(file,pdf,'source.pdf',{...state,pages:[]},next.fingerprint),/pages/);
        assert.equal((await readProject(file)).fingerprint,next.fingerprint);
        assert.deepEqual(await fs.readdir(folder),['sample.shifter']);
        await fs.unlink(file);
        await assert.rejects(replaceProject(file,pdf,'source.pdf',state,next.fingerprint),{code:'ENOENT'});
        assert.deepEqual(await fs.readdir(folder),[]);
    } finally { await fs.rm(folder,{recursive:true,force:true}); }
});
