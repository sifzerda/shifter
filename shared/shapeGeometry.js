export const SHAPE_KINDS = ['rectangle', 'ellipse', 'line', 'arrow'];
export const isClosedShape = kind => kind === 'rectangle' || kind === 'ellipse';

export function validateShapeObject(o) {
    const color = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    if (!SHAPE_KINDS.includes(o.shapeKind) || !color(o.color) || !color(o.fillColor) ||
        typeof o.filled !== 'boolean' || !Number.isFinite(o.thickness) || o.thickness < 0.5 || o.thickness > 12 ||
        !Number.isFinite(o.opacity) || o.opacity < 0.1 || o.opacity > 1 ||
        ![o.width, o.height].every(n => Number.isFinite(n) && n > 0 && n <= 100000) ||
        (!isClosedShape(o.shapeKind) && (!Array.isArray(o.points) || o.points.length !== 2 ||
            !Array.from(o.points).every(p => Array.isArray(p) && p.length === 2 && Array.from(p).every(n => Number.isFinite(n) && n >= 0 && n <= 1)) ||
            (o.points[0][0] === o.points[1][0] && o.points[0][1] === o.points[1][1])))) {
        throw new Error('Invalid shape object.');
    }
}

// Identical local SVG geometry for the renderer and PDF export.
function rawShapePath(o) {
    validateShapeObject(o);
    const w = o.width, h = o.height;
    if (o.shapeKind === 'rectangle') return `M 0 0 L ${w} 0 L ${w} ${h} L 0 ${h} Z`;
    if (o.shapeKind === 'ellipse') {
        const x = w / 2, y = h / 2, k = 0.5522847498, dx = x*k, dy = y*k;
        return `M ${w} ${y} C ${w} ${y+dy} ${x+dx} ${h} ${x} ${h} C ${x-dx} ${h} 0 ${y+dy} 0 ${y} C 0 ${y-dy} ${x-dx} 0 ${x} 0 C ${x+dx} 0 ${w} ${y-dy} ${w} ${y} Z`;
    }
    const [[x1,y1],[x2,y2]] = o.points.map(([x,y]) => [x*w,y*h]);
    const line = `M ${x1} ${y1} L ${x2} ${y2}`;
    if (o.shapeKind === 'line') return line;
    const length = Math.hypot(x2-x1,y2-y1);
    const ux = (x2-x1)/length, uy = (y2-y1)/length;
    const head = Math.min(length*0.4, Math.max(8,o.thickness*4));
    const bx = x2-ux*head, by = y2-uy*head, wing = head*0.5;
    return `${line} M ${bx-uy*wing} ${by+ux*wing} L ${x2} ${y2} L ${bx+uy*wing} ${by-ux*wing}`;
}

export function shapePath(o) {
    return rawShapePath(o).replace(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi, value => Number(value).toFixed(6).replace(/\.?0+$/, "") || "0");
}
