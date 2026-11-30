const { clamp } = require("./numbers.cjs");

function getTrimRange(settings, duration) {
  const maximum = duration || Number.MAX_SAFE_INTEGER;
  const start = clamp(settings.trimStart, 0, maximum, 0);
  const hasEnd = settings.trimEnd !== "" && settings.trimEnd != null;
  if (hasEnd && !Number.isFinite(Number(settings.trimEnd))) {
    throw new Error("Trim end must be a finite number.");
  }
  const end = hasEnd ? clamp(settings.trimEnd, 0, maximum, duration) : duration || null;
  if (end !== null && end <= start) {
    throw new Error("Trim end must be greater than trim start.");
  }
  return { start, length: end === null ? 0 : end - start };
}

module.exports = { getTrimRange };
