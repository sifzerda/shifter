function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function clampInteger(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? clamp(Math.round(number), min, max, fallback) : fallback;
}

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function parseFrameRate(value) {
  const [numerator, denominator = 1] = String(value || "").split("/").map(Number);
  return positive(numerator / denominator);
}

module.exports = { clamp, clampInteger, positive, parseFrameRate };
