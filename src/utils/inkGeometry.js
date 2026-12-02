// Each stroke stores normalized coordinates, independent of zoom and object size.
export const MAX_INK_POINTS = 2048;

export function appendInkPoint(points, position, geometry) {
    const x = Math.max(0, Math.min(geometry.width, position.x));
    const y = Math.max(0, Math.min(geometry.height, position.y));
    if (!Number.isFinite(x) || !Number.isFinite(y) || points.length >= MAX_INK_POINTS) return false;
    const last = points.at(-1);
    if (last && Math.hypot(x - last[0], y - last[1]) < 0.5) return false;
    points.push([x, y]);
    return true;
}

export function createInkObject(points, pageId, geometry, settings) {
    if (points.length < 2) return null;
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);
    const left = Math.min(...xs), top = Math.min(...ys);
    const width = Math.max(Math.min(4, geometry.width), Math.max(...xs) - left);
    const height = Math.max(Math.min(4, geometry.height), Math.max(...ys) - top);
    const x = Math.min(left, geometry.width - width);
    const y = Math.min(top, geometry.height - height);
    return {
        id: crypto.randomUUID(), pageId, type: "ink", x, y, width, height,
        pdfLeft: geometry.left, pdfTop: geometry.top, rotation: 0,
        color: settings.inkColor, thickness: settings.inkThickness, opacity: settings.inkOpacity,
        points: points.map(([px, py]) => [(px - x) / width, (py - y) / height]),
    };
}
