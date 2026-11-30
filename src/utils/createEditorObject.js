// src/utils/createEditorObject.js

import { constrainObject } from "./editorGeometry";

function createMarkProperties(settings) {
    return {
        width: settings.markSize,
        height: settings.markSize,
        color: settings.markColor,
        thickness: settings.markThickness,
    };
}

const OBJECT_FACTORIES = {
    text: (settings) => ({
        text: "",
        width: 180,
        height: 42,
        fontFamily: settings.fontFamily,
        fontSize: settings.fontSize,
        color: settings.fontColor,
        bold: settings.bold,
        italic: settings.italic,
        underline: settings.underline,
        alignment: settings.alignment,
    }),

    check: createMarkProperties,
    cross: createMarkProperties,

    highlight: (settings) => ({
        width: 120,
        height: 16,
        color: settings.highlightColor,
        opacity: settings.highlightOpacity,
    }),
};

export function createEditorObject({
    type,
    pageId,
    position,
    geometry,
    settings,
}) {
    if (!Object.hasOwn(OBJECT_FACTORIES, type)) {
        throw new Error(`Unsupported editor object: ${type}`);
    }

    const object = {
        id: crypto.randomUUID(),
        pageId,
        type,

        x: position.x,
        y: position.y,

        pdfLeft: geometry.left,
        pdfTop: geometry.top,

        width: 100,
        height: 30,

        opacity: 1,

        ...OBJECT_FACTORIES[type](settings),
    };

    return constrainObject(object, geometry);
}