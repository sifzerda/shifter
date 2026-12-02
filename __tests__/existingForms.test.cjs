const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { assertUnsigned, describeFields, applyChanges, inspectForm, saveFilledForm } = require('../electron/pdf/editor/existingForms.cjs');

class Field {
    constructor(name, value, readOnly = false) { Object.assign(this, { name, value, readOnly }); }
    getName() { return this.name; }
    isReadOnly() { return this.readOnly; }
    isRequired() { return false; }
}
class Text extends Field {
    isPassword() { return false; }
    isFileSelector() { return false; }
    isRichFormatted() { return false; }
    isMultiline() { return false; }
    getMaxLength() { return 20; }
    getText() { return this.value; }
    setText(value) { this.value = value; }
}
class Check extends Field {
    isChecked() { return this.value; }
    check() { this.value = true; }
    uncheck() { this.value = false; }
}
class Choice extends Field {
    getOptions() { return ['A', 'B']; }
    getSelected() { return this.value; }
    select(value) { this.value = value; }
    clear() { this.value = []; }
    isMultiselect() { return false; }
}
class Radio extends Choice { clear() { this.value = ''; } }
class Dropdown extends Choice {}
class List extends Choice { isMultiselect() { return true; } }
class Signature extends Field {}
const lib = { PDFTextField: Text, PDFCheckBox: Check, PDFRadioGroup: Radio, PDFDropdown: Dropdown, PDFOptionList: List, PDFSignature: Signature };
function fixture() {
    const fields = [new Text('name', 'Original'), new Check('accept', false), new Radio('choice', 'A'), new Dropdown('country', ['A']), new List('list', ['A']), new Text('locked', 'Unchanged', true), new Signature('signature')];
    return { getFields: () => fields, getField: name => fields.find(f => f.name === name) };
}
test('detect existing field types and retain original names and values', () => {
    const fields = describeFields(fixture(), lib);
    assert.deepEqual(fields.map(f => f.kind), ['text','checkbox','radio','dropdown','list','text','signature']);
    assert.equal(fields[0].value, 'Original');
    assert.equal(fields[5].readOnly, true);
    assert.equal(fields[6].readOnly, true);
    assert.equal(fields[4].multiple, true);
});
test('apply only requested edits and reject read-only, unknown and invalid values', () => {
    const form = fixture();
    applyChanges(form, [{name:'name',value:'Ada'},{name:'accept',value:true},{name:'choice',value:'B'},{name:'country',value:[]},{name:'list',value:['A','B']}], lib);
    assert.deepEqual(form.getFields().slice(0,6).map(f => f.value), ['Ada',true,'B',[],['A','B'],'Unchanged']);
    for (const change of [{name:'locked',value:'x'},{name:'signature',value:'x'},{name:'unknown',value:'x'},{name:'name',value:'a\nb'},{name:'accept',value:'yes'},{name:'choice',value:'C'},{name:'country',value:['A','B']},{name:'list',value:['A','A']}]) {
        assert.throws(() => applyChanges(form,[change],lib));
    }
    assert.throws(() => applyChanges(form, [{name:'name',value:'a'},{name:'name',value:'b'}],lib));
});
test('reject signature dictionaries, certification permissions and XFA before rewriting', () => {
    class Dict extends Map {}
    class Arr extends Array { size() { return this.length; } get(i) { return this[i]; } }
    const types = { PDFDict: Dict, PDFArray: Arr, PDFName: { of: s => s } };
    const pdf = (dict, catalog = new Dict()) => ({ catalog, context: { enumerateIndirectObjects: () => [[1, dict]] } });
    assert.doesNotThrow(() => assertUnsigned(pdf(new Dict([['FT','/Sig']])),types));
    for (const key of ['ByteRange','DocMDP','XFA']) assert.throws(() => assertUnsigned(pdf(new Dict([['nested',new Arr(new Dict([[key,1]]))]])),types));
    assert.throws(() => assertUnsigned(pdf(new Dict(),new Dict([['Perms',1]])),types));
});
let runtimeAvailable = true;
try { require.resolve('pdf-lib'); } catch { runtimeAvailable = false; }
test('real PDF form round trip retains widgets, pages, and unchanged fields', { skip: !runtimeAvailable }, async () => {
    const { PDFDocument } = require('pdf-lib');
    const directory = await fs.mkdtemp(path.join(os.tmpdir(),'shifter-form-'));
    try {
        const pdf = await PDFDocument.create();
        const page = pdf.addPage(); pdf.addPage();
        const form = pdf.getForm();
        const name = form.createTextField('name'); name.setText('Before'); name.addToPage(page,{x:20,y:700,width:100,height:20});
        const check = form.createCheckBox('accept'); check.addToPage(page,{x:20,y:650,width:20,height:20});
        const choice = form.createDropdown('choice'); choice.addOptions(['A','B']); choice.select('A'); choice.addToPage(page,{x:20,y:600,width:100,height:20});
        const locked = form.createTextField('locked'); locked.setText('Keep'); locked.addToPage(page,{x:20,y:550,width:100,height:20}); locked.enableReadOnly();
        const source = path.join(directory,'source.pdf'); const output = path.join(directory,'output.pdf');
        const original = Buffer.from(await pdf.save()); await fs.writeFile(source,original);
        const selected = await inspectForm(source); assert.equal(selected.fields.length,4);
        await saveFilledForm(selected.bytes,[{name:'name',value:'After'},{name:'accept',value:true},{name:'choice',value:['B']}],output);
        const filled = await PDFDocument.load(await fs.readFile(output));
        assert.equal(filled.getPageCount(),2);
        assert.equal(filled.getForm().getTextField('name').getText(),'After');
        assert.equal(filled.getForm().getCheckBox('accept').isChecked(),true);
        assert.deepEqual(filled.getForm().getDropdown('choice').getSelected(),['B']);
        assert.equal(filled.getForm().getTextField('locked').getText(),'Keep');
        assert.equal(filled.getForm().getTextField('locked').isReadOnly(),true);
        assert.deepEqual(await fs.readFile(source),original);
        await assert.rejects(saveFilledForm(selected.bytes,[{name:'name',value:'Again'}],output),{code:'EEXIST'});
    } finally { await fs.rm(directory,{recursive:true,force:true}); }
});
