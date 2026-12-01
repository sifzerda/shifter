const { loadRewritePDF, saveRewritePDF } = require("./rewritePDF.cjs");

function chooseSmaller(original, candidate) {
    return candidate.length < original.length ? candidate : original;
}

async function compressPDF({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    const { input, bytes: original, pdf } = await loadRewritePDF(inputPaths);
    onProgress(35);
    const candidate = await pdf.save({ useObjectStreams: true, updateFieldAppearances: false, addDefaultPage: false });
    const bytes = chooseSmaller(original, candidate);
    onProgress(85);
    return saveRewritePDF({ input, outputFolder, settings, suffix: "compressed",
        bytes, pageCount: pdf.getPageCount(), metadata: { originalSize: original.length } });
}

module.exports = { compressPDF, chooseSmaller };
