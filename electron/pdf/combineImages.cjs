const { PDFDocument } = require("pdf-lib");
const { savePDF } = require("./pdfUtils.cjs");
const { addImagePage } = require("./addImagePage.cjs");

async function combineImages({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    const document = await PDFDocument.create();
    for (let index = 0; index < inputPaths.length; index++) {
        await addImagePage(document, inputPaths[index], settings);
        onProgress(Math.round((index + 1) / inputPaths.length * 90));
    }
    document.setCreator("Shifter");
    document.setProducer("Shifter");
    return [await savePDF({
        pdf: document,
        outputFolder,
        filename: settings.filename || "combined-images",
    })];
}

module.exports = { combineImages };
