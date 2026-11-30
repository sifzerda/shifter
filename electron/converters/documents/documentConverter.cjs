// electron/converters/documentConverter.cjs

const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");

const { normalizeDocumentFormat, getDocumentOutputFormats } = require("../../shared/documentFormats.cjs");
const { convertPDFToImages } = require("./documents/pdfToImage.cjs");
const { reserveOutputPath } = require("../utils/outputPath.cjs");
const { convertWithPandoc } = require("./documents/pandocConverter.cjs");
const { wordToHTML, wordToText, textToWord } = require("./documents/wordConverter.cjs");
const { extractPDFText } = require("./documents/pdfConverter.cjs");
const { sanitizeDocumentHTML, htmlToMarkdown, createHTMLDocument } = require("./documents/htmlConverter.cjs");
const { markdownToHTML } = require("./documents/markdownConverter.cjs");
const { textToHTML, textToMarkdown } = require("./documents/textConverter.cjs");
const { printHTMLToPDF } = require("./documents/printToPDF.cjs");

const MAX_DOCUMENT_SIZE = 100 * 1024 * 1024;

const PDF_IMAGE_FORMATS = new Set([
    "png",
    "jpg",
    "webp",
    "tiff",
]);

function readText(inputPath) {
    return fs.readFile(inputPath, "utf8");
}

function writeText(outputPath, text) {
    return fs.writeFile(outputPath, text, "utf8");
}

async function writeHTML(html, outputPath) {
    await writeText(
        outputPath,
        createHTMLDocument(html)
    );

    return outputPath;
}

async function pandocToHTML({
    inputPath,
    inputFormat,
    workingFolder,
}) {
    const intermediate = path.join(
        workingFolder,
        "intermediate.html"
    );

    await convertWithPandoc({
        inputPath,
        outputPath: intermediate,
        inputFormat,
        outputFormat: "html",
    });

    return sanitizeDocumentHTML(
        await readText(intermediate)
    );
}

const HTML_CONVERTERS = {
    docx: ({ inputPath }) =>
        wordToHTML(inputPath),

    md: async ({ inputPath }) =>
        markdownToHTML(
            await readText(inputPath)
        ),

    txt: async ({ inputPath }) =>
        textToHTML(
            await readText(inputPath)
        ),

    html: async ({ inputPath }) =>
        sanitizeDocumentHTML(
            await readText(inputPath)
        ),

    odt: pandocToHTML,

    rtf: pandocToHTML,
};

const PDF_CONVERTERS = {
    txt: ({ text, outputPath }) =>
        writeText(outputPath, text),

    md: ({ text, outputPath }) =>
        writeText(
            outputPath,
            textToMarkdown(text)
        ),

    html: ({ text, outputPath }) =>
        writeHTML(
            textToHTML(text),
            outputPath
        ),

    docx: ({ text, outputPath, settings }) =>
        textToWord({
            text,
            outputPath,
            settings,
        }),
};

function documentToHTML(context) {
    const { inputFormat } = context;

    if (!Object.hasOwn(
        HTML_CONVERTERS,
        inputFormat
    )) {
        throw new Error(
            `Cannot convert ${inputFormat} into HTML.`
        );
    }

    return HTML_CONVERTERS[inputFormat](
        context
    );
}

async function convertFromPDF(context) {
    const {
        inputPath,
        outputFormat,
        settings,
        onProgress,
    } = context;

    if (!Object.hasOwn(
        PDF_CONVERTERS,
        outputFormat
    )) {
        throw new Error(
            "Unsupported PDF conversion."
        );
    }

    const { text } = await extractPDFText({
        inputPath,
        settings,
        onProgress,
    });

    return PDF_CONVERTERS[outputFormat]({
        ...context,
        text,
    });
}

async function convertViaHTML(
    context,
    html,
    filename
) {
    const intermediate = path.join(
        context.workingFolder,
        filename
    );

    await writeHTML(
        html,
        intermediate
    );

    return convertWithPandoc({
        inputPath: intermediate,

        outputPath: context.outputPath,

        inputFormat: "html",

        outputFormat: context.outputFormat,
    });
}

const OUTPUT_CONVERTERS = {
    pdf: async (context) => {
        const html = await documentToHTML(
            context
        );

        return printHTMLToPDF({
            html,

            outputPath: context.outputPath,

            settings: context.settings,
        });
    },

    html: async (context) => {
        const html = await documentToHTML(
            context
        );

        return writeHTML(
            html,
            context.outputPath
        );
    },
};

const DIRECT_CONVERTERS = {
    "docx:txt": async ({
        inputPath,
        outputPath,
    }) => {
        const text = await wordToText(
            inputPath
        );

        return writeText(
            outputPath,
            text
        );
    },

    "html:md": async ({
        inputPath,
        outputPath,
    }) => {
        const html = await readText(
            inputPath
        );

        return writeText(
            outputPath,
            htmlToMarkdown(html)
        );
    },

    "txt:docx": async ({
        inputPath,
        outputPath,
        settings,
    }) => {
        const text = await readText(
            inputPath
        );

        return textToWord({
            text,
            outputPath,
            settings,
        });
    },

    "txt:md": async ({
        inputPath,
        outputPath,
    }) => {
        const text = await readText(
            inputPath
        );

        return writeText(
            outputPath,
            textToMarkdown(text)
        );
    },
};

const INPUT_CONVERTERS = {
    txt: async (context) => {
        const text = await readText(
            context.inputPath
        );

        return convertViaHTML(
            context,
            textToHTML(text),
            "plain-text.html"
        );
    },

    html: async (context) => {
        const html = await readText(
            context.inputPath
        );

        return convertViaHTML(
            context,
            html,
            "sanitized.html"
        );
    },
};

async function routeConversion(context) {
    const {
        inputFormat,
        outputFormat,
    } = context;

    // PDF text extraction and reconstruction.
    if (inputFormat === "pdf") {
        return convertFromPDF(context);
    }

    // Conversions targeting PDF or HTML.
    if (Object.hasOwn(
        OUTPUT_CONVERTERS,
        outputFormat
    )) {
        return OUTPUT_CONVERTERS[
            outputFormat
        ](context);
    }

    // Specific input/output format pairs.
    const conversionKey =
        `${inputFormat}:${outputFormat}`;

    if (Object.hasOwn(
        DIRECT_CONVERTERS,
        conversionKey
    )) {
        return DIRECT_CONVERTERS[
            conversionKey
        ](context);
    }

    // Input formats requiring preprocessing.
    if (Object.hasOwn(
        INPUT_CONVERTERS,
        inputFormat
    )) {
        return INPUT_CONVERTERS[
            inputFormat
        ](context);
    }

    // Remaining structured documents.
    return convertWithPandoc({
        inputPath: context.inputPath,
        outputPath: context.outputPath,
        inputFormat,
        outputFormat,
    });
}

async function convertDocument({
    inputPath,
    outputFolder,
    outputFormat,
    settings = {},
    onProgress = () => {},
}) {
    const inputFormat =
        normalizeDocumentFormat(
            path.extname(inputPath)
        );

    const supported =
        getDocumentOutputFormats(
            inputFormat
        );

    if (!supported.includes(outputFormat)) {
        throw new Error(
            `Unsupported conversion: ${inputFormat} to ${outputFormat}.`
        );
    }

    const originalStats = await fs.stat(
        inputPath
    );

    if (!originalStats.isFile()) {
        throw new Error(
            "Invalid input document."
        );
    }

    if (
        originalStats.size >
        MAX_DOCUMENT_SIZE
    ) {
        throw new Error(
            "Document exceeds the current 100 MB safety limit."
        );
    }

    if (
        inputFormat === "pdf" &&
        PDF_IMAGE_FORMATS.has(outputFormat)
    ) {
        return convertPDFToImages({
            inputPath,
            outputFolder,
            outputFormat,
            settings,
            onProgress,
        });
    }

    const workingFolder = await fs.mkdtemp(
        path.join(
            os.tmpdir(),
            "shifter-document-"
        )
    );

    let outputPath = null;

    try {
        const temporaryOutput = path.join(
            workingFolder,
            `converted.${outputFormat}`
        );

        await routeConversion({
            inputPath,
            inputFormat,

            outputPath: temporaryOutput,

            outputFormat,
            workingFolder,
            settings,
            onProgress,
        });

        const temporaryStats = await fs.stat(
            temporaryOutput
        );

        if (
            !temporaryStats.isFile() ||
            temporaryStats.size === 0
        ) {
            throw new Error(
                "The converter did not produce a valid document."
            );
        }

        outputPath = await reserveOutputPath(
            inputPath,
            outputFolder,
            outputFormat
        );

        await fs.copyFile(
            temporaryOutput,
            outputPath
        );

        const outputStats = await fs.stat(
            outputPath
        );

        onProgress(100);

        return {
            outputPath,

            outputSize: outputStats.size,

            originalSize: originalStats.size,

            format: outputFormat,
        };
    } catch (error) {
        if (outputPath) {
            await fs.unlink(outputPath)
                .catch(() => {});
        }

        throw error;
    } finally {
        await fs.rm(workingFolder, {
            recursive: true,
            force: true,
        }).catch(() => {});
    }
}

module.exports = {
    convertDocument,
};