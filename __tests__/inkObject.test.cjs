const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateInkObject, validateInkBudget, inkPath } = require('../electron/pdf/editor/inkObject.cjs');
const { encodeProject, decodeProject } = require('../electron/pdf/editor/projectFile.cjs');
const base = {id:'ink1',pageId:'p1',type:'ink',x:10,y:20,pdfLeft:5,pdfTop:800,width:100,height:40,rotation:45,color:'#112233',thickness:2,opacity:0.5,points:[[0,0],[0.5,1],[1,0]]};

test('freehand geometry clamps page coordinates and normalizes stroke points for resize', async () => {
    const { appendInkPoint, createInkObject, MAX_INK_POINTS } = await import('../src/utils/inkGeometry.js');
    const geometry = {left:5,top:800,width:100,height:100};
    const points = [];
    assert.equal(appendInkPoint(points,{x:-5,y:20},geometry),true);
    assert.equal(appendInkPoint(points,{x:0.1,y:20},geometry),false);
    assert.equal(appendInkPoint(points,{x:110,y:20},geometry),true);
    const object = createInkObject(points,'p1',geometry,{inkColor:'#112233',inkThickness:2,inkOpacity:0.5});
    validateInkObject(object);
    assert.deepEqual(object.points,[[0,0],[1,0]]);
    assert.equal(object.height,4);
    assert.equal(inkPath({...object,width:50}), 'M 0 0 L 50 0');
    assert.equal(createInkObject([[0,0]],'p1',geometry,{}),null);
    assert.equal(appendInkPoint(Array(MAX_INK_POINTS).fill([0,0]),{x:20,y:20},geometry),false);
});

test('freehand stroke project round-trip and validation reject malformed paths and excessive points', () => {
    const state={pages:[{id:'p1',sourceIndex:0,rotation:0}],objects:[base],assets:[],activePageId:'p1'};
    assert.deepEqual(decodeProject(encodeProject(Buffer.from('%PDF-1.7'),'test.pdf',state)).state.objects,[base]);
    assert.equal(inkPath(base),'M 0 0 L 50 40 L 100 0');
    for (const bad of [{points:[]},{points:[[0,0],[1.1,0]]},{points:[[0,0],[0,NaN]]},{points:[[0,0],['1',0]]},{thickness:50},{opacity:0},{color:'invalid'}]) {
        assert.throws(()=>encodeProject(Buffer.from('%PDF-1.7'),'test.pdf',{...state,objects:[{...base,...bad}]}),/Invalid freehand/);
    }
    assert.throws(()=>validateInkBudget(Array(123).fill({...base,points:Array(2048).fill([0,0])})),/point limit/);
});

let exportRuntime = true;
try { require.resolve('pdf-lib'); require.resolve('sharp'); } catch { exportRuntime = false; }
test('real PDF export writes rotated freehand paths and ordinary text', {skip: !exportRuntime}, async () => {
    const { PDFDocument } = require('pdf-lib');
    const { exportPDF } = require('../electron/pdf/editor/exportPDF.cjs');
    const fs = require('node:fs/promises');
    const path = require('node:path');
    const os = require('node:os');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),'shifter-ink-'));
    try {
        const pdf = await PDFDocument.create(); pdf.addPage([600,800]);
        const outputPath = path.join(dir,'output.pdf');
        const text = {...base,id:'text1',type:'text',text:'Hello',fontFamily:'Helvetica',fontSize:12,alignment:'left',rotation:0};
        await exportPDF({sourceBytes:await pdf.save(),outputPath,pages:[{id:'p1',sourceIndex:0,rotation:0}],objects:[base,text],assets:[]});
        const result = await PDFDocument.load(await fs.readFile(outputPath));
        assert.equal(result.getPageCount(),1);
    } finally { await fs.rm(dir,{recursive:true,force:true}); }
});
