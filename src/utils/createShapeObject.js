import { isClosedShape } from '../../shared/shapeGeometry.js';

export function createShapeObject(start, end, pageId, geometry, settings, id, constrain = false) {
    const clampPoint = p => ({x: Math.max(0, Math.min(geometry.width,p.x)), y: Math.max(0, Math.min(geometry.height,p.y))});
    const a = clampPoint(start), b = clampPoint(end);
    if (constrain && isClosedShape(settings.shapeKind)) {
        const sx = b.x < a.x ? -1 : 1, sy = b.y < a.y ? -1 : 1;
        const size = Math.min(Math.max(Math.abs(b.x-a.x), Math.abs(b.y-a.y)),
            sx < 0 ? a.x : geometry.width-a.x, sy < 0 ? a.y : geometry.height-a.y);
        b.x = a.x + sx*size;
        b.y = a.y + sy*size;
        if (size < 4) return null;
    }
    if (![a.x,a.y,b.x,b.y].every(Number.isFinite) || Math.hypot(b.x-a.x,b.y-a.y) < 1) return null;
    const width = Math.max(Math.min(4,geometry.width),Math.abs(b.x-a.x));
    const height = Math.max(Math.min(4,geometry.height),Math.abs(b.y-a.y));
    const x = Math.min(a.x,b.x,geometry.width-width), y = Math.min(a.y,b.y,geometry.height-height);
    return {
        id, pageId, type:'shape', shapeKind:settings.shapeKind, x,y,width,height,
        pdfLeft:geometry.left,pdfTop:geometry.top,rotation:0,
        color:settings.shapeColor, thickness:settings.shapeThickness, opacity:settings.shapeOpacity,
        filled:settings.shapeFilled, fillColor:settings.shapeFillColor,
        ...(!isClosedShape(settings.shapeKind) && {points:[a,b].map(p=>[(p.x-x)/width,(p.y-y)/height])}),
    };
}
