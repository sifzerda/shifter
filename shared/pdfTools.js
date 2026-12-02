// shared/pdfTools.js

export const PDF_TOOLS = {
    MERGE: "merge",
    SPLIT: "split",
    IMAGES: "images",
    ROTATE: "rotate",
    COMPRESS: "compress",
    CROP: "crop",
    OCR: "ocr",
    HEADER_FOOTER: "headerFooter",
};

export const PDF_TOOL_CONFIG = {
    ocr: { title: "Offline OCR", description: "Recognise scanned text and create searchable copies.", multiple: false, minimumFiles: 1 },
    headerFooter: {
        title: "Headers and footers",
        description: "Add custom text and page numbers to selected pages.",
        multiple: false,
        minimumFiles: 1,
    },
    crop: {
        title: "Crop PDF",
        description: "Trim visible page margins without deleting content.",
        multiple: false,
        minimumFiles: 1,
    },
    compress: {
        title: "Compress PDF",
        description: "Optimise PDF structure without reducing image quality.",
        multiple: false,
        minimumFiles: 1,
    },
    merge: {
        title: "Merge PDFs",
        description: "Combine multiple PDF documents into one.",
        multiple: true,
        minimumFiles: 2,
    },

    split: {
        title: "Split PDF",
        description: "Save individual PDF pages as separate documents.",
        multiple: false,
        minimumFiles: 1,
    },

    images: {
        title: "Images to PDF",
        description: "Combine multiple images into one PDF document.",
        multiple: true,
        minimumFiles: 1,
    },

    rotate: {
        title: "Rotate PDF",
        description: "Rotate selected pages in a PDF document.",
        multiple: false,
        minimumFiles: 1,
    },
};

export const DEFAULT_PDF_SETTINGS = {
    filename: "",
    ocrLanguage: "eng",
    ocrFormat: "pdf",
    ocrDpi: 300,

    firstPage: "",
    lastPage: "",

    rotation: 90,
    headerText: "",
    footerText: "Page {page} of {total}",
    headerAlign: "center",
    footerAlign: "center",
    stampFont: "Noto Sans",
    stampFontSize: 12,
    stampColor: "#000000",
    stampMargin: 24,
    stampStart: 1,
    cropTop: 0,
    cropRight: 0,
    cropBottom: 0,
    cropLeft: 0,

    pageSize: "A4",
    orientation: "auto",
    margin: 10,
    imageDpi: 150,

    lossless: true,
    quality: 90,
};