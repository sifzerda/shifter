// electron/converters/documents/textConverter.cjs

const {
  escapeHTML,
} = require("./htmlConverter.cjs");

function textToHTML(text) {
  return String(text)
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((paragraph) => {
      const escaped = escapeHTML(paragraph)
        .replace(/\n/g, "<br>");

      return `<p>${escaped}</p>`;
    })
    .join("\n");
}

function textToMarkdown(text) {
  return String(text)
    .replace(
      /[\\`*_{}[\]()#+.!|>~-]/g,
      "\\$&"
    );
}

module.exports = {
  textToHTML,
  textToMarkdown,
};