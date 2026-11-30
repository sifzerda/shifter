// src/utils/editorGeometry.js

export function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function getPageGeometry(viewport, view) {
    const [left, bottom, right, top] = view;

    const origin = viewport.convertToViewportPoint(
        left,
        top
    );

    const horizontal = viewport.convertToViewportPoint(
        left + 1,
        top
    );

    const vertical = viewport.convertToViewportPoint(
        left,
        top - 1
    );

    const matrix = [
        horizontal[0] - origin[0],
        horizontal[1] - origin[1],

        vertical[0] - origin[0],
        vertical[1] - origin[1],

        origin[0],
        origin[1],
    ];

    return {
        left,
        top,

        width: right - left,
        height: top - bottom,

        viewport,

        transform: `matrix(${matrix.join(",")})`,
    };
}

export function getPointerPosition(
    event,
    element,
    geometry
) {
    const bounds = element.getBoundingClientRect();

    const viewportX =
        (event.clientX - bounds.left) *
        geometry.viewport.width / bounds.width;

    const viewportY =
        (event.clientY - bounds.top) *
        geometry.viewport.height / bounds.height;

    const [pdfX, pdfY] =
        geometry.viewport.convertToPdfPoint(
            viewportX,
            viewportY
        );

    return {
        x: pdfX - geometry.left,

        y: geometry.top - pdfY,
    };
}

export function constrainObject(object, geometry) {
    const width = clamp(
        object.width,
        Math.min(4, geometry.width),
        geometry.width
    );

    const height = clamp(
        object.height,
        Math.min(4, geometry.height),
        geometry.height
    );

    return {
        ...object,

        width,
        height,

        x: clamp(
            object.x,
            0,
            geometry.width - width
        ),

        y: clamp(
            object.y,
            0,
            geometry.height - height
        ),
    };
}

export function createRectangle(start, end) {
    return {
        x: Math.min(start.x, end.x),

        y: Math.min(start.y, end.y),

        width: Math.abs(end.x - start.x),

        height: Math.abs(end.y - start.y),
    };
}