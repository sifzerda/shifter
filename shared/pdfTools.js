// shared/pdfTools.js

export const PDF_TOOLS = {
    MERGE: "merge",
    SPLIT: "split",
    IMAGES: "images",
    ROTATE: "rotate",
    COMPRESS: "compress",
};

export const PDF_TOOL_CONFIG = {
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

    firstPage: "",
    lastPage: "",

    rotation: 90,

    pageSize: "A4",
    orientation: "auto",
    margin: 10,
    imageDpi: 150,

    lossless: true,
    quality: 90,
};