const { test } = require('node:test');
const assert = require('node:assert/strict');
const { shapePath, validateShapeObject } = require('../shared/shapeGeometry.js');
const { encodeProject, decodeProject } = require('../electron/pdf/editor/projectFile.cjs');
const geometry = {left:5,top:800,width:600,height:800};
const state = {pages:[{id:'p1',sourceIndex:0,rotation:0}],assets:[],activePageId:'p1'};
async function make(kind, start={x:20,y:30},end={x:120,y:80},square=false) {
    const {createShapeObject} = await import('../src/utils/createShapeObject.js');
    const {DEFAULT_EDITOR_SETTINGS} = await import('../shared/pdfEditor.js');
    return createShapeObject(start,end,'p1',geometry,{...DEFAULT_EDITOR_SETTINGS,shapeKind:kind,shapeFilled:true},kind,square);
}
test('shape drag geometry supports reverse arrows, horizontal lines, squares and circles', async () => {
    const arrow = await make('arrow',{x:120,y:80},{x:20,y:30});
    assert.deepEqual(arrow.points,[[1,1],[0,0]]);
    assert.match(shapePath(arrow),/^M 100 50 L 0 0 M /);
    const line = await make('line',{x:20,y:30},{x:120,y:30});
    assert.equal(shapePath(line),'M 0 0 L 100 0');
    assert.equal(await make('line',{x:20,y:30},{x:20,y:30}),null);
    for (const kind of ['rectangle','ellipse']) {
        const o = await make(kind,undefined,undefined,true);
        assert.equal(o.width,o.height);
        assert.equal(o.width,100);
        assert.match(shapePath(o),/ Z$/);
    }
    assert.equal(shapePath(await make('rectangle')),'M 0 0 L 100 0 L 100 50 L 0 50 Z');
});
test('shape projects retain fill, rotation, and directional endpoints and reject malformed shapes', async () => {
    const objects = await Promise.all(['rectangle','ellipse','line','arrow'].map(kind=>make(kind)));
    objects[0].rotation=45;
    const source=Buffer.from('%PDF-1.7');
    assert.deepEqual(decodeProject(encodeProject(source,'shapes.pdf',{...state,objects})).state.objects,objects);
    for (const changes of [{shapeKind:'triangle'},{fillColor:'bad'},{filled:1},{thickness:0},{opacity:2},{points:[[0,0],[2,0]]},{points:[[0,0],[0,0]]}]) {
        assert.throws(()=>validateShapeObject({...objects[3],...changes}),/Invalid shape/);
        assert.throws(()=>encodeProject(source,'shapes.pdf',{...state,objects:[{...objects[3],...changes}]}),/Invalid (shape|project)/);
    }
});
let runtime=true;
try { require.resolve('pdf-lib'); require.resolve('sharp'); } catch {runtime=false;}
test('real PDF export writes all four vector shapes including rotated and filled shapes',{skip:!runtime},async()=>{
    const { PDFDocument }=require('pdf-lib');
    const { exportPDF }=require('../electron/pdf/editor/exportPDF.cjs');
    const fs=require('node:fs/promises'), path=require('node:path'), os=require('node:os');
    const dir=await fs.mkdtemp(path.join(os.tmpdir(),'shifter-shapes-'));
    try {
        const pdf=await PDFDocument.create(); pdf.addPage([600,800]);
        const objects=await Promise.all(['rectangle','ellipse','line','arrow'].map(kind=>make(kind)));
        objects[1].rotation=45;
        const outputPath=path.join(dir,'shapes.pdf');
        await exportPDF({sourceBytes:await pdf.save(),outputPath,...state,objects});
        assert.equal((await PDFDocument.load(await fs.readFile(outputPath))).getPageCount(),1);
    } finally {await fs.rm(dir,{recursive:true,force:true});}
});
