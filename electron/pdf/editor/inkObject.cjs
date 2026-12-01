const MAX_INK_POINTS = 2048;
const MAX_TOTAL_INK_POINTS = 250000;

function validateInkObject(object) {
    const { points, thickness, opacity, color } = object;
    if (!Array.isArray(points) || points.length < 2 || points.length > MAX_INK_POINTS ||
        !Array.from(points).every(p => Array.isArray(p) && p.length === 2 && Array.from(p).every(n => Number.isFinite(n) && n >= 0 && n <= 1)) ||
        !Number.isFinite(thickness) || thickness < 0.5 || thickness > 12 ||
        !Number.isFinite(opacity) || opacity < 0.1 || opacity > 1 ||
        typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color)) {
        throw new Error('Invalid freehand drawing.');
    }
}

function validateInkBudget(objects) {
    let count = 0;
    for (const object of objects) {
        if (object?.type !== 'ink') continue;
        validateInkObject(object);
        count += object.points.length;
        if (count > MAX_TOTAL_INK_POINTS) throw new Error('Freehand drawing point limit exceeded.');
    }
}

function inkPath(object) {
    validateInkObject(object);
    return object.points.map(([x,y], i) => `${i ? 'L' : 'M'} ${Number((x*object.width).toFixed(5))} ${Number((y*object.height).toFixed(5))}`).join(' ');
}
module.exports = { validateInkObject, validateInkBudget, inkPath };
