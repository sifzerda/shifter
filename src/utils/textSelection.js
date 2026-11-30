// src/utils/textSelection.js

import { clamp } from "./editorGeometry";

function convertPoint(x, y, bounds, geometry) {
    const viewport = geometry.viewport;

    const viewportX =
        (x - bounds.left) *
        viewport.width / bounds.width;

    const viewportY =
        (y - bounds.top) *
        viewport.height / bounds.height;

    const [pdfX, pdfY] =
        viewport.convertToPdfPoint(
            viewportX,
            viewportY
        );

    return {
        x: pdfX - geometry.left,
        y: geometry.top - pdfY,
    };
}

function convertRectangle(rect, bounds, geometry) {
    const points = [
        convertPoint(rect.left, rect.top, bounds, geometry),
        convertPoint(rect.right, rect.top, bounds, geometry),
        convertPoint(rect.left, rect.bottom, bounds, geometry),
        convertPoint(rect.right, rect.bottom, bounds, geometry),
    ];

    const left = clamp(
        Math.min(...points.map((point) => point.x)),
        0,
        geometry.width
    );

    const right = clamp(
        Math.max(...points.map((point) => point.x)),
        0,
        geometry.width
    );

    const top = clamp(
        Math.min(...points.map((point) => point.y)),
        0,
        geometry.height
    );

    const bottom = clamp(
        Math.max(...points.map((point) => point.y)),
        0,
        geometry.height
    );

    return {
        x: left,
        y: top,

        width: right - left,
        height: bottom - top,
    };
}

export function getSelectionRectangles({
    selection,
    container,
    surface,
    geometry,
}) {
    if (
        !selection ||
        selection.isCollapsed ||
        !selection.rangeCount ||
        !container ||
        !surface
    ) {
        return [];
    }

    const range = selection.getRangeAt(0);

    if (
        !container.contains(range.startContainer) ||
        !container.contains(range.endContainer)
    ) {
        return [];
    }

    const bounds = surface.getBoundingClientRect();

    if (!bounds.width || !bounds.height) {
        return [];
    }

    const unique = new Map();

    for (const rect of range.getClientRects()) {
        if (rect.width < 1 || rect.height < 1) {
            continue;
        }

        const converted = convertRectangle(
            rect,
            bounds,
            geometry
        );

        if (
            converted.width < 0.5 ||
            converted.height < 0.5
        ) {
            continue;
        }

        const key = [
            converted.x,
            converted.y,
            converted.width,
            converted.height,
        ]
            .map((value) => value.toFixed(2))
            .join(":");

        unique.set(key, converted);
    }

    return [...unique.values()];
}