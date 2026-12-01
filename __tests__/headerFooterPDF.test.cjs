const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { validateSettings, expandText, placement, headerFooterPDF } = require('../electron/pdf/headerFooterPDF.cjs');

test('header/footer settings and numbering reject malformed input', () => {
    assert.equal(validateSettings().footerText, 'Page {page} of {total}');
    assert.equal(expandText('{page}/{total} (original {index})', 10, 20, 3), '10/20 (original 3)');
    for (const settings of [{stampFont:'../bad'}, {stampStart:1.5}, {stampMargin:-1}, {stampFontSize:Infinity}, {stampColor:'red'}, {headerAlign:'bad'}, {headerText:'a\nb'}, {headerText:'', footerText:''}]) assert.throws(() => validateSettings(settings));
});

test('header/footer geometry follows displayed orientation and visible crop boundaries', () => {
    const box = {x:10,y:20,width:200,height:300};
    const at = (angle, align='left', header=false) => placement(box,box,angle,40,10,2,15,align,header);
    assert.deepEqual(at(0), {x:25,y:37,angle:0,height:300});
    assert.deepEqual(at(90), {x:193,y:35,angle:90,height:200});
    assert.deepEqual(at(180), {x:195,y:303,angle:180,height:300});
    assert.deepEqual(at(270), {x:27,y:305,angle:270,height:200});
    assert.equal(at(0,'right',true).x,155);
    assert.equal(at(0,'center',true).y,295);
    assert.throws(() => placement(box,box,0,190,10,2,15,'left',false), /fit/);
});
let lib;
try { lib = require('pdf-lib'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('real header/footer PDF preserves source and existing form, rejects signed input', {skip:!lib}, async () => {
    const folder = await fs.mkdtemp(path.join(os.tmpdir(),'shifter-stamp-'));
    try {
        const pdf = await lib.PDFDocument.create();
        const first = pdf.addPage([200,300]);
        pdf.addPage([200,300]).setRotation(lib.degrees(90));
        const field = pdf.getForm().createTextField('name');
        field.addToPage(first,{x:20,y:20,width:100,height:20}); field.setText('Example');
        const input = path.join(folder,'source.pdf');
        const bytes = Buffer.from(await pdf.save()); await fs.writeFile(input,bytes);
        const [result] = await headerFooterPDF({inputPaths:[input],outputFolder:folder,settings:{firstPage:2,stampFont:'Helvetica',stampStart:9}});
        const restored = await lib.PDFDocument.load(await fs.readFile(result.path));
        assert.equal(restored.getPageCount(),2);
        assert.equal(restored.getPage(1).getRotation().angle,90);
        assert.equal(restored.getForm().getTextField('name').getText(),'Example');
        assert.deepEqual(await fs.readFile(input),bytes);
        pdf.catalog.set(lib.PDFName.of('Perms'),pdf.context.obj({})); await fs.writeFile(input,await pdf.save());
        await assert.rejects(headerFooterPDF({inputPaths:[input],outputFolder:folder}),/signature|certification/);
    } finally { await fs.rm(folder,{recursive:true,force:true}); }
});
