const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getRotationMatrix } = require('../electron/pdf/editor/objectRotation.cjs');
const object = { x: 20, y: 30, width: 80, height: 40, pdfLeft: 10, pdfTop: 500, rotation: 90 };
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
test('PDF rotation preserves centre and maps clockwise editor rotation to PDF coordinates', () => {
    const [a,b,c,d,e,f] = getRotationMatrix(object);
    const apply = (x,y) => [a*x+c*y+e,b*x+d*y+f];
    const centre = apply(70,450);
    close(centre[0],70); close(centre[1],450);
    const right = apply(110,450);
    close(right[0],70); close(right[1],410);
    assert.equal(getRotationMatrix({...object, rotation:0}),null);
    assert.equal(getRotationMatrix({...object, rotation:360}),null);
});
test('rotated resize preserves opposite edge and locked image ratio', async () => {
    const { resizeRotatedObject, pointerRotation, normalizeRotation } = await import('../src/utils/editorGeometry.js');
    const next = resizeRotatedObject(object,0,20,'e');
    close(next.width,100); close(next.height,40);
    close(next.x,10); close(next.y,40);
    const locked = resizeRotatedObject({...object,type:'image',lockAspectRatio:true},0,20,'e');
    close(locked.width/locked.height,2);
    assert.equal(normalizeRotation(-90),270);
    assert.equal(pointerRotation({...object,rotation:0},{x:100,y:50},{x:60,y:90}),90);
});
