// src/utils/createEditorObject.js

import {
    constrainObject,
} from "./editorGeometry";

function createTextProperties(settings) {
    return {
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
    };
}

function createMarkProperties(settings) {
    return {
        width: settings.markSize,
        height: settings.markSize,

        color: settings.markColor,

        thickness: settings.markThickness,
    };
}

function createHighlightProperties(settings) {
    return {
        width: 120,
        height: 16,

        color: settings.highlightColor,

        opacity: settings.highlightOpacity,
    };
}

const OBJECT_FACTORIES = {
    text: createTextProperties,

    check: createMarkProperties,

    cross: createMarkProperties,

    highlight: createHighlightProperties,
};

export function createEditorObject({
    type,
    pageId,
    position,
    geometry,
    settings,
}) {
    if (!Object.hasOwn(
        OBJECT_FACTORIES,
        type
    )) {
        throw new Error(
            `Unsupported editor object: ${type}`
        );
    }

    const base = {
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
    };

    const properties =
        OBJECT_FACTORIES[type](settings);

    return constrainObject(
        {
            ...base,
            ...properties,
        },

        geometry
    );
}