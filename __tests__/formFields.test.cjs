const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateFormObject, addFormField, fieldName } = require('../electron/pdf/editor/formFields.cjs');
const { encodeProject, decodeProject } = require('../electron/pdf/editor/projectFile.cjs');
const base = { id:'field1', pageId:'p1', type:'form', fieldKind:'text', fieldName:'Customer name', fieldValue:'Ada', fieldOptions:['One','Two'], required:true, x:10,y:20,pdfLeft:5,pdfTop:800,width:180,height:40,rotation:0 };
const font = { getCharacterSet: () => Array.from({length:95},(_,i)=>i+32), widthOfTextAtSize:(s,n)=>s.length*n/2 };
const kinds = { text:'TextField', multiline:'TextField', checkbox:'CheckBox', radio:'RadioGroup', dropdown:'Dropdown', list:'OptionList' };
test('new form kinds produce interactive field API calls and correct PDF coordinates (mocked PDF-lib)', () => {
    for (const [kind, method] of Object.entries(kinds)) {
        const calls=[];
        const field = new Proxy({}, { get:(_,key)=>(...args)=>calls.push([key,...args]) });
        const form = { ['create'+method]: name => {calls.push(['create',name]); return field;} };
        const page = { drawText: (...args)=>calls.push(['label',...args]) };
        const fieldValue = kind==='checkbox' ? true : ['radio','dropdown','list'].includes(kind) ? 'Two' : 'Ada';
        addFormField(form,page,{...base,fieldKind:kind,fieldValue},font);
        assert.deepEqual(calls[0],['create','Customer_name_field1']);
        assert.ok(calls.some(c=>c[0]==='enableRequired'));
        if (kind==='radio') { assert.equal(calls.filter(c=>c[0]==='addOptionToPage').length,2); }
        else { const bounds=calls.find(c=>c[0]==='addToPage')[2]; assert.equal(bounds.x,15); assert.equal(bounds.y,740); }
        if (kind==='multiline') assert.ok(calls.some(c=>c[0]==='enableMultiline'));
        if (kind==='checkbox') assert.ok(calls.some(c=>c[0]==='check'));
        if (['radio','dropdown','list'].includes(kind)) assert.ok(calls.some(c=>c[0]==='select' && c[1]==='Two'));
    }
});
test('form validation rejects invalid kinds, values, options, rotation and unsupported glyphs', () => {
    for (const changes of [{fieldKind:'constructor'},{fieldKind:'checkbox'},{fieldKind:'radio',fieldValue:'Missing'},{fieldOptions:['One','One']},{rotation:90},{width:0}]) assert.throws(()=>validateFormObject({...base,...changes}));
    assert.throws(()=>addFormField({}, {}, {...base,fieldValue:'漢'},font),/cannot export/);
    assert.notEqual(fieldName(base),fieldName({...base,id:'field2'}));
});
test('form fields survive editable project round-trip', () => {
    const objects = Object.keys(kinds).map((fieldKind,i)=>({...base,id:`field${i}`,fieldKind,fieldValue:fieldKind==='checkbox'?true:['radio','dropdown','list'].includes(fieldKind)?'Two':'Ada'}));
    const state={pages:[{id:'p1',sourceIndex:0,rotation:0}],objects,assets:[],activePageId:'p1'};
    assert.deepEqual(decodeProject(encodeProject(Buffer.from('%PDF-1.7'),'test.pdf',state)).state.objects,objects);
});

let exportRuntime = true;
try { require.resolve('pdf-lib'); require.resolve('sharp'); } catch { exportRuntime = false; }
test('real editor export retains new interactive form alongside a rotated visual object', { skip: !exportRuntime }, async () => {
    const { PDFDocument } = require('pdf-lib');
    const { exportPDF } = require('../electron/pdf/editor/exportPDF.cjs');
    const fs = require('node:fs/promises');
    const path = require('node:path');
    const os = require('node:os');
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-editor-form-'));
    try {
        const pdf = await PDFDocument.create(); pdf.addPage([600,800]);
        const outputPath = path.join(dir,'output.pdf');
        await exportPDF({sourceBytes:await pdf.save(), outputPath, pages:[{id:'p1',sourceIndex:0,rotation:0}], objects:[base,{id:'mark1',pageId:'p1',type:'check',x:50,y:100,pdfLeft:0,pdfTop:800,width:20,height:20,rotation:45,color:'#000000',thickness:2}],assets:[]});
        const result = await PDFDocument.load(await fs.readFile(outputPath));
        assert.equal(result.getForm().getTextField(fieldName(base)).getText(),'Ada');
        assert.equal(result.getPageCount(),1);
    } finally { await fs.rm(dir,{recursive:true,force:true}); }
});
