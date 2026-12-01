// shared/pdfEditor.js

export const EDITOR_TOOLS = {
    SELECT: "select",
    TEXT: "text",
    CHECK: "check",
    CROSS: "cross",
    HIGHLIGHT: "highlight",
    TEXT_HIGHLIGHT: "text-highlight",
    IMAGE: "image",
    SIGNATURE: "signature",
    FORM: "form",
    INK: "ink",
    SHAPE: "shape",
};

export const HIGHLIGHT_COLORS = [
    { name: "Yellow", color: "#CEFF05" },
    { name: "Pink", color: "#ff69d4" },
    { name: "Blue", color: "#00dfff" },
    { name: "Green", color: "#55ff00" },
    { name: "Orange", color: "#ff9b00" },
    { name: "Purple", color: "#9E86E9" },
];

export const DEFAULT_EDITOR_SETTINGS = {
    fontFamily: "Noto Sans",
    fontSize: 12,
    fontColor: "#000000",

    bold: false,
    italic: false,
    underline: false,

    alignment: "left",

    markColor: "#000000",
    markSize: 18,
    markThickness: 2,

    highlightColor: "#CEFF05",
    highlightOpacity: 0.4,

    shapeKind: "rectangle",
    shapeColor: "#000000",
    shapeThickness: 2,
    shapeOpacity: 1,
    shapeFilled: false,
    shapeFillColor: "#ffffff",

    inkColor: "#000000",
    inkThickness: 2,
    inkOpacity: 1,

    imageOpacity: 1,
    lockAspectRatio: true,
};

export const ZOOM_LEVELS = [
    0.25,
    0.5,
    0.75,
    1,
    1.25,
    1.5,
    2,
    2.5,
    3,
];

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 3;