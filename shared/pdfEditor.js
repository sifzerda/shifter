// shared/pdfEditor.js

export const EDITOR_TOOLS = {
    SELECT: "select",
    TEXT: "text",
    CHECK: "check",
    CROSS: "cross",
    HIGHLIGHT: "highlight",
    IMAGE: "image",
    SIGNATURE: "signature",
};

export const HIGHLIGHT_COLORS = [
    { name: "Yellow", color: "#ffff00" },
    { name: "Pink", color: "#ff69d4" },
    { name: "Blue", color: "#00dfff" },
    { name: "Green", color: "#55ff00" },
    { name: "Orange", color: "#ff9b00" },
];

export const DEFAULT_EDITOR_SETTINGS = {
    fontFamily: "Helvetica",
    fontSize: 12,
    fontColor: "#000000",

    bold: false,
    italic: false,
    underline: false,

    alignment: "left",

    markColor: "#000000",
    markSize: 18,
    markThickness: 2,

    highlightColor: "#ffff00",
    highlightOpacity: 0.4,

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