function getPageRange(settings, pageCount) {
  function parsePage(value, fallback) {
    if (value === "" || value == null) return fallback;
    const page = Number(value);
    if (!Number.isInteger(page) || page < 1 || page > pageCount) {
      throw new Error(`Page must be between 1 and ${pageCount}.`);
    }
    return page;
  }
  const first = parsePage(settings.firstPage, 1);
  const last = parsePage(settings.lastPage, pageCount);
  if (last < first) throw new Error("Last page cannot precede first page.");
  return { first, last };
}

module.exports = { getPageRange };
