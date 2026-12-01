const { readLimited, writeNewFile } = require('./digitalSigning.cjs');
const { assertFontCoverage } = require('./fontCoverage.cjs');
const MAX_PDF = 100 * 1024 * 1024;
const MAX_FIELDS = 1000;

function assertUnsigned(pdf, lib) {
    if (pdf.catalog.has(lib.PDFName.of('Perms'))) throw new Error('PDF contains document permissions and cannot be rewritten safely.');
    // Inspect parsed dictionaries, including objects stored in compressed streams.
    const seen = new Set();
    function inspect(value) {
        if (seen.has(value)) return;
        seen.add(value);
        if (value instanceof lib.PDFDict) {
            const type = value.get(lib.PDFName.of('Type'))?.toString();
            if (value.has(lib.PDFName.of('ByteRange')) || value.has(lib.PDFName.of('DocMDP')) ||
                type === '/Sig' || type === '/DocTimeStamp') throw new Error('Signed or certified PDFs cannot be rewritten safely.');
            if (value.has(lib.PDFName.of('XFA'))) throw new Error('XFA forms are not supported.');
            for (const [, child] of value.entries()) inspect(child);
        } else if (value instanceof lib.PDFArray) {
            for (let i = 0; i < value.size(); i++) inspect(value.get(i));
        }
    }
    for (const [, value] of pdf.context.enumerateIndirectObjects()) inspect(value);
}

function describeField(field, lib) {
    const base = { name: field.getName(), readOnly: field.isReadOnly(), required: field.isRequired() };
    if (field instanceof lib.PDFTextField) {
        if (field.isPassword() || field.isFileSelector() || field.isRichFormatted()) return { ...base, kind: 'unsupported', readOnly: true };
        return { ...base, kind: field.isMultiline() ? 'multiline' : 'text', value: field.getText() ?? '', maxLength: field.getMaxLength() ?? 10000 };
    }
    if (field instanceof lib.PDFCheckBox) return { ...base, kind: 'checkbox', value: field.isChecked() };
    if (field instanceof lib.PDFRadioGroup) return { ...base, kind: 'radio', value: field.getSelected() ?? '', options: field.getOptions() };
    if (field instanceof lib.PDFDropdown || field instanceof lib.PDFOptionList) return {
        ...base, kind: field instanceof lib.PDFDropdown ? 'dropdown' : 'list', value: field.getSelected(), options: field.getOptions(), multiple: field.isMultiselect(),
    };
    return { ...base, kind: field instanceof lib.PDFSignature ? 'signature' : 'unsupported', readOnly: true };
}

function describeFields(form, lib) {
    const fields = form.getFields();
    if (fields.length > MAX_FIELDS) throw new Error('Too many form fields.');
    const result = fields.map(field => describeField(field, lib));
    if (new Set(result.map(field => field.name)).size !== result.length) throw new Error('Duplicate field names are not supported.');
    return result;
}

function applyChanges(form, changes, lib) {
    if (!Array.isArray(changes) || !changes.length || changes.length > MAX_FIELDS) throw new Error('Invalid form changes.');
    const fields = new Map(describeFields(form, lib).map(field => [field.name, field]));
    const seen = new Set();
    const validate = (condition, name) => { if (!condition) throw new Error(`Invalid value for field: ${name}`); };
    for (const change of changes) {
        const name = change?.name;
        const info = fields.get(name);
        if (!info || info.readOnly || seen.has(name)) throw new Error('Unknown, duplicate or read-only field.');
        seen.add(name);
        const field = form.getField(name);
        const value = change.value;
        if (info.kind === 'text' || info.kind === 'multiline') {
            validate(typeof value === 'string' && value.length <= Math.min(info.maxLength, 10000) &&
                !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(value) &&
                (info.kind === 'multiline' || !/[\r\n\t]/.test(value)), name);
            field.setText(value || undefined);
        } else if (info.kind === 'checkbox') {
            validate(typeof value === 'boolean', name);
            if (value) field.check(); else field.uncheck();
        } else if (info.kind === 'radio') {
            validate(typeof value === 'string' && (value === '' || info.options.includes(value)), name);
            if (value) field.select(value); else field.clear();
        } else if (info.kind === 'dropdown' || info.kind === 'list') {
            validate(Array.isArray(value) && value.length <= info.options.length && (info.multiple || value.length <= 1) &&
                new Set(value).size === value.length && value.every(option => info.options.includes(option)), name);
            if (value.length) field.select(value); else field.clear();
        } else throw new Error('Unsupported field type.');
    }
}

async function loadForm(bytes, lib = require('pdf-lib')) {
    const pdf = await lib.PDFDocument.load(bytes, { updateMetadata: false });
    assertUnsigned(pdf, lib);
    const form = pdf.getForm();
    if (form.hasXFA()) throw new Error('XFA forms are not supported.');
    return { pdf, form, lib };
}

async function inspectForm(filePath) {
    const bytes = await readLimited(filePath, MAX_PDF);
    const { form, lib } = await loadForm(bytes);
    return { bytes, fields: describeFields(form, lib) };
}

async function saveFilledForm(bytes, changes, outputPath) {
    const { pdf, form, lib } = await loadForm(bytes);
    applyChanges(form, changes, lib);
    // Only regenerate changed field appearances; preserve untouched widgets.
    const font = await pdf.embedFont(lib.StandardFonts.Helvetica);
    for (const { name } of changes) {
        const field = form.getField(name);
        if (field instanceof lib.PDFTextField || field instanceof lib.PDFDropdown || field instanceof lib.PDFOptionList) {
            const text = field instanceof lib.PDFTextField ? field.getText() ?? '' : field.getSelected().join('\n');
            assertFontCoverage(font, text, 'Helvetica (form fields)');
            if (field instanceof lib.PDFOptionList) assertFontCoverage(font, field.getOptions().join('\n'), 'Helvetica (form fields)');
            field.defaultUpdateAppearances(font);
        } else field.defaultUpdateAppearances();
    }
    return writeNewFile(outputPath, await pdf.save({ updateFieldAppearances: false }));
}
module.exports = { assertUnsigned, describeFields, applyChanges, inspectForm, saveFilledForm };
