const { assertFontCoverage } = require('./fontCoverage.cjs');
const KINDS = new Set(['text', 'multiline', 'checkbox', 'radio', 'dropdown', 'list']);
const CHOICE = new Set(['radio', 'dropdown', 'list']);
function validateFormObject(o) {
    if (!o || !KINDS.has(o.fieldKind) || typeof o.id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(o.id) ||
        typeof o.fieldName !== 'string' || o.fieldName.length > 64 || typeof o.required !== 'boolean' ||
        ![o.x,o.y,o.pdfLeft,o.pdfTop,o.width,o.height].every(n => Number.isFinite(n) && Math.abs(n) <= 100000) ||
        o.width <= 0 || o.height <= 0 || (o.rotation !== undefined && o.rotation !== 0)) throw new Error('Invalid form field.');
    if (!Array.isArray(o.fieldOptions) || o.fieldOptions.length < 1 || o.fieldOptions.length > 12 ||
        new Set(o.fieldOptions).size !== o.fieldOptions.length || o.fieldOptions.some(v => typeof v !== 'string' || !v.trim() || v.length > 100 || /[\r\n\x00-\x1f]/.test(v))) throw new Error('Invalid form options.');
    if (o.fieldKind === 'checkbox' ? typeof o.fieldValue !== 'boolean' : typeof o.fieldValue !== 'string' || o.fieldValue.length > 10000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(o.fieldValue) || (o.fieldKind !== 'multiline' && /[\r\n\t]/.test(o.fieldValue))) throw new Error('Invalid form value.');
    if (CHOICE.has(o.fieldKind) && o.fieldValue !== '' && !o.fieldOptions.includes(o.fieldValue)) throw new Error('Invalid selected option.');
}
function fieldName(o) {
    return `${o.fieldName.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Field'}_${o.id}`;
}
const BUILDERS = {
    text(form, name, o, page, bounds, font) {
        const field = form.createTextField(name);
        if (o.fieldKind === 'multiline') field.enableMultiline();
        field.setText(o.fieldValue);
        field.addToPage(page, { ...bounds, font });
        return field;
    },
    checkbox(form, name, o, page, bounds) {
        const field = form.createCheckBox(name);
        field.addToPage(page, bounds);
        if (o.fieldValue) field.check();
        return field;
    },
    radio(form, name, o, page, bounds, font) {
        const field = form.createRadioGroup(name);
        const row = bounds.height / o.fieldOptions.length;
        if (row < 12 || bounds.width < 24) throw new Error('Enlarge the radio group to fit all options.');
        const size = Math.min(12, row - 2);
        const fontSize = Math.min(10, row - 2);
        o.fieldOptions.forEach((option, i) => {
            const y = bounds.y + bounds.height - (i + 1) * row + (row - size) / 2;
            if (font.widthOfTextAtSize(option, fontSize) > bounds.width - size - 4) throw new Error('Enlarge the radio group to fit its labels.');
            field.addOptionToPage(option, page, { x: bounds.x, y, width: size, height: size, borderWidth: 1 });
            page.drawText(option, { x: bounds.x + size + 4, y: y + (size - fontSize) / 2, size: fontSize, font });
        });
        if (o.fieldValue) field.select(o.fieldValue);
        return field;
    },
    dropdown(form, name, o, page, bounds, font) {
        return addChoice(form.createDropdown(name), o, page, bounds, font);
    },
    list(form, name, o, page, bounds, font) {
        return addChoice(form.createOptionList(name), o, page, bounds, font);
    },
};
BUILDERS.multiline = BUILDERS.text;
function addChoice(field, o, page, bounds, font) {
    field.addOptions(o.fieldOptions);
    if (o.fieldValue) field.select(o.fieldValue);
    field.addToPage(page, { ...bounds, font });
    return field;
}
function addFormField(form, page, o, font) {
    validateFormObject(o);
    if (o.width < 8 || o.height < 8) throw new Error('Enlarge the form field before exporting.');
    if (typeof o.fieldValue === 'string') assertFontCoverage(font, o.fieldValue, 'Helvetica (form fields)');
    if (CHOICE.has(o.fieldKind)) o.fieldOptions.forEach(option => assertFontCoverage(font, option, 'Helvetica (form fields)'));
    const bounds = { x: o.pdfLeft + o.x, y: o.pdfTop - o.y - o.height, width: o.width, height: o.height, borderWidth: 1 };
    const field = BUILDERS[o.fieldKind](form, fieldName(o), o, page, bounds, font);
    if (o.required) field.enableRequired();
    return field;
}
module.exports = { validateFormObject, addFormField, fieldName };
