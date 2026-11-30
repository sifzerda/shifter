// electron/converters/documents/htmlConverter.cjs

const sanitizeHtml = require("sanitize-html");
const TurndownService = require("turndown");

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function sanitizeDocumentHTML(html) {
    return sanitizeHtml(html, {
        allowedTags: [
            "h1", "h2", "h3",
            "h4", "h5", "h6",

            "p", "div", "span",
            "br", "hr",

            "strong", "b",
            "em", "i", "u",
            "s", "del",

            "sup", "sub",

            "ul", "ol", "li",

            "table", "thead", "tbody",
            "tfoot", "tr", "th", "td",

            "blockquote",
            "pre", "code",

            "a", "img",

            "figure", "figcaption",
        ],

        allowedAttributes: {
            a: ["href", "title"],

            img: ["src", "alt", "width", "height"],

            td: ["colspan", "rowspan"],

            th: ["colspan", "rowspan"],

            ol: ["start"],
        },

        allowedSchemes: [
            "http",
            "https",
            "mailto",
        ],

        allowedSchemesByTag: {
            img: ["data"],
        },

        allowProtocolRelative: false,

        exclusiveFilter(frame) {
            if (frame.tag !== "img") {
                return false;
            }

            return !/^data:image\/(?:png|jpeg|gif|webp);base64,/i
                .test(frame.attribs.src || "");
        },

        disallowedTagsMode: "discard",
    });
}

function htmlToMarkdown(html) {
    const turndown = new TurndownService({
        headingStyle: "atx",
        bulletListMarker: "-",
        codeBlockStyle: "fenced",
        emDelimiter: "*",
        strongDelimiter: "**",
    });

    return turndown.turndown(
        sanitizeDocumentHTML(html)
    );
}

function createHTMLDocument(body, title = "Document") {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; img-src data:; style-src 'unsafe-inline';">
  <title>${escapeHTML(title)}</title>
</head>
<body>
${sanitizeDocumentHTML(body)}
</body>
</html>`;
}

module.exports = {
    escapeHTML,
    sanitizeDocumentHTML,
    htmlToMarkdown,
    createHTMLDocument,
};