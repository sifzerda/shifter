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

export function normalizeRotation(angle) {
    return ((angle % 360) + 360) % 360;
}

export function rotateVector(x, y, degrees) {
    const angle = degrees * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    return { x: x * c - y * s, y: x * s + y * c };
}

export function pointerRotation(object, start, position) {
    const cx = object.x + object.width / 2;
    const cy = object.y + object.height / 2;
    const angle = (p) => Math.atan2(p.y - cy, p.x - cx);
    return normalizeRotation(Math.round((object.rotation || 0) +
        (angle(position) - angle(start)) * 180 / Math.PI));
}

// Resize in object-local coordinates, preserving the opposite edge or corner.
export function resizeRotatedObject(object, dx, dy, direction) {
    const rotation = object.rotation || 0;
    const delta = rotateVector(dx, dy, -rotation);
    const hx = direction.includes("e") ? 1 : direction.includes("w") ? -1 : 0;
    const hy = direction.includes("s") ? 1 : direction.includes("n") ? -1 : 0;
    let width = Math.max(4, object.width + hx * delta.x);
    let height = Math.max(4, object.height + hy * delta.y);
    if (["image", "signature"].includes(object.type) && object.lockAspectRatio) {
        const sx = width / object.width, sy = height / object.height;
        const scale = Math.max(4 / object.width, 4 / object.height,
            !hy || (hx && Math.abs(sx - 1) >= Math.abs(sy - 1)) ? sx : sy);
        width = object.width * scale;
        height = object.height * scale;
    }
    const shift = rotateVector(hx * (width - object.width) / 2,
        hy * (height - object.height) / 2, rotation);
    return {
        x: object.x + (object.width - width) / 2 + shift.x,
        y: object.y + (object.height - height) / 2 + shift.y,
        width, height,
    };
}
