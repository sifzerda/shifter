// electron/converters/documents/markdownConverter.cjs

const {
  sanitizeDocumentHTML,
} = require("./htmlConverter.cjs");

async function markdownToHTML(markdown) {
  const { marked } = await import("marked");

  const html = await marked.parse(markdown, {
    gfm: true,
    breaks: false,
  });

  return sanitizeDocumentHTML(html);
}

module.exports = {
  markdownToHTML,
};