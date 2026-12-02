// Editor coordinates grow downwards; PDF coordinates grow upwards.
function getRotationMatrix(object) {
    const rotation = (object.rotation || 0) % 360;
    if (!rotation) return null;
    const angle = rotation * Math.PI / 180;
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = object.pdfLeft + object.x + object.width / 2;
    const y = object.pdfTop - object.y - object.height / 2;
    return [c, -s, s, c, x - c * x - s * y, y + s * x - c * y];
}
module.exports = { getRotationMatrix };
