// shared/documentFormats.cjs

const DOCUMENT_INPUT_FORMATS = [
    "pdf",
    "docx",
    "odt",
    "rtf",
    "txt",
    "html",
    "htm",
    "md",
    "markdown",
];

const DOCUMENT_OUTPUT_FORMATS = [
    "pdf",
    "docx",
    "odt",
    "rtf",
    "txt",
    "html",
    "md",
    "png",
    "jpg",
    "webp",
    "tiff",
];

const DOCUMENT_CONVERSION_PAIRS = {
    pdf: ["txt", "docx", "html", "md", "png", "jpg", "webp", "tiff"],
    docx: ["pdf", "odt", "rtf", "txt", "html", "md"],
    odt: ["pdf", "docx", "rtf", "txt", "html", "md"],
    rtf: ["pdf", "docx", "odt", "txt", "html", "md"],
    txt: ["pdf", "docx", "odt", "rtf", "html", "md"],
    html: ["pdf", "docx", "odt", "rtf", "txt", "md"],
    md: ["pdf", "docx", "odt", "rtf", "txt", "html"],
};

const DEFAULT_DOCUMENT_SETTINGS = {
    pageSize: "A4",
    orientation: "portrait",
    margin: 20,
    fontSize: 12,
    preserveLayout: true,
    firstPage: "",
    lastPage: "",
    renderDpi: 150,
    imageQuality: 90,
};

function normalizeDocumentFormat(format) {
    const normalized = String(format)
        .toLowerCase()
        .replace(/^\./, "");

    if (normalized === "htm") return "html";
    if (normalized === "markdown") return "md";

    return normalized;
}

function getDocumentOutputFormats(extension) {
    const format = normalizeDocumentFormat(extension);

    if (
        !Object.hasOwn(
            DOCUMENT_CONVERSION_PAIRS,
            format
        )
    ) {
        return [];
    }

    return [
        ...DOCUMENT_CONVERSION_PAIRS[format],
    ];
}

module.exports = {
    DOCUMENT_INPUT_FORMATS,
    DOCUMENT_OUTPUT_FORMATS,
    DOCUMENT_CONVERSION_PAIRS,
    DEFAULT_DOCUMENT_SETTINGS,
    normalizeDocumentFormat,
    getDocumentOutputFormats,
};