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

function createImageProperties(
    settings,
    asset,
    geometry
) {
    if (
        !asset ||
        asset.width <= 0 ||
        asset.height <= 0
    ) {
        throw new Error("Invalid image asset.");
    }

    const scale = Math.min(
        180 / asset.width,
        180 / asset.height,
        geometry.width / asset.width,
        geometry.height / asset.height
    );

    return {
        assetId: asset.id,

        width: asset.width * scale,
        height: asset.height * scale,

        aspectRatio:
            asset.width / asset.height,

        opacity: settings.imageOpacity ?? 1,

        lockAspectRatio:
            settings.lockAspectRatio !== false,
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

    image: createImageProperties,

    signature: createImageProperties,
};

export function createEditorObject({
    type,
    pageId,
    position,
    geometry,
    settings,
    asset = null,
}) {
    if (!Object.hasOwn(OBJECT_FACTORIES, type)) {
        throw new Error(
            `Unsupported editor object: ${type}`
        );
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

        ...OBJECT_FACTORIES[type](
            settings,
            asset,
            geometry
        ),
    };

    return constrainObject(
        object,
        geometry
    );
}