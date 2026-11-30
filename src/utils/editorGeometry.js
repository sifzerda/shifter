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

export function resizeProportional(
    object,
    dx,
    dy,
    direction,
    geometry
) {
    const ratio =
        object.width / object.height;

    const horizontal =
        direction.includes("e") ||
        direction.includes("w");

    const vertical =
        direction.includes("n") ||
        direction.includes("s");

    const anchorX =
        direction.includes("w")
            ? object.x + object.width
            : object.x;

    const anchorY =
        direction.includes("n")
            ? object.y + object.height
            : object.y;

    const proposedWidth =
        object.width +
        (
            direction.includes("w")
                ? -dx
                : dx
        );

    const proposedHeight =
        object.height +
        (
            direction.includes("n")
                ? -dy
                : dy
        );

    const horizontalScale =
        proposedWidth / object.width;

    const verticalScale =
        proposedHeight / object.height;

    const requestedScale =
        horizontal && vertical
            ? Math.abs(horizontalScale - 1) >=
              Math.abs(verticalScale - 1)
                ? horizontalScale
                : verticalScale
            : horizontal
                ? horizontalScale
                : verticalScale;

    const maxWidth =
        direction.includes("w")
            ? anchorX
            : geometry.width - anchorX;

    const maxHeight =
        direction.includes("n")
            ? anchorY
            : geometry.height - anchorY;

    const maxScale = Math.max(
        0,
        Math.min(
            maxWidth / object.width,
            maxHeight / object.height
        )
    );

    const minScale = Math.min(
        maxScale,
        Math.max(
            4 / object.width,
            4 / object.height
        )
    );

    const scale = clamp(
        requestedScale,
        minScale,
        maxScale
    );

    const width = object.width * scale;

    const height = width / ratio;

    return {
        x: direction.includes("w")
            ? anchorX - width
            : anchorX,

        y: direction.includes("n")
            ? anchorY - height
            : anchorY,

        width,
        height,
    };
}