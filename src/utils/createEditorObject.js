// src/utils/createEditorObject.js
import { constrainObject } from "./editorGeometry";

const markProperties = (settings) => ({
    width: settings.markSize,
    height: settings.markSize,
    color: settings.markColor,
    thickness: settings.markThickness,
});

function imageProperties(settings, asset, geometry) {
    if (!asset || !Number.isFinite(asset.width) || !Number.isFinite(asset.height) ||
        asset.width <= 0 || asset.height <= 0) {
        throw new Error("Invalid image asset.");
    }
    const scale = Math.min(180 / asset.width, 180 / asset.height,
        geometry.width / asset.width, geometry.height / asset.height);
    return {
        assetId: asset.id,
        width: asset.width * scale,
        height: asset.height * scale,
        aspectRatio: asset.width / asset.height,
        opacity: settings.imageOpacity ?? 1,
        lockAspectRatio: settings.lockAspectRatio !== false,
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
    check: markProperties,
    cross: markProperties,
    highlight: (settings) => ({
        width: 120,
        height: 16,
        color: settings.highlightColor,
        opacity: settings.highlightOpacity,
    }),
    image: imageProperties,
    signature: imageProperties,
    form: () => ({ width: 180, height: 32, fieldKind: "text", fieldName: "Field", fieldValue: "", fieldOptions: ["Option 1", "Option 2"], required: false }),
};

export function createEditorObject({ type, pageId, position, geometry, settings, asset = null }) {
    if (!Object.hasOwn(OBJECT_FACTORIES, type)) {
        throw new Error(`Unsupported editor object: ${type}`);
    }
    return constrainObject({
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
        rotation: 0,
        ...OBJECT_FACTORIES[type](settings, asset, geometry),
    }, geometry);
}
