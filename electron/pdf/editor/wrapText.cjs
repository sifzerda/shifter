// electron/pdf/editor/wrapText.cjs

function measureText(font, text, fontSize) {
    return font.widthOfTextAtSize(
        text,
        fontSize
    );
}

function splitLongWord({
    word,
    font,
    fontSize,
    maxWidth,
}) {
    const segments = [];

    let current = "";

    for (const character of word) {
        const candidate =
            current + character;

        const width = measureText(
            font,
            candidate,
            fontSize
        );

        if (current && width > maxWidth) {
            segments.push(current);

            current = character;
        } else {
            current = candidate;
        }
    }

    if (current) {
        segments.push(current);
    }

    return segments;
}

function wrapParagraph({
    paragraph,
    font,
    fontSize,
    maxWidth,
}) {
    if (!paragraph) return [""];

    const words = paragraph
        .split(/(\s+)/)
        .filter(Boolean);

    const lines = [];

    let current = "";

    for (const word of words) {
        const candidate = current + word;

        if (
            measureText(
                font,
                candidate,
                fontSize
            ) <= maxWidth
        ) {
            current = candidate;

            continue;
        }

        if (current.trimEnd()) {
            lines.push(current.trimEnd());
        }

        current = "";

        if (!word.trim()) continue;

        if (
            measureText(
                font,
                word,
                fontSize
            ) <= maxWidth
        ) {
            current = word;

            continue;
        }

        const segments = splitLongWord({
            word,
            font,
            fontSize,
            maxWidth,
        });

        lines.push(
            ...segments.slice(0, -1)
        );

        current =
            segments.at(-1) || "";
    }

    if (current || !lines.length) {
        lines.push(current.trimEnd());
    }

    return lines;
}

function wrapText({
    text,
    font,
    fontSize,
    maxWidth,
}) {
    const paragraphs = text
        .replace(/\r\n?/g, "\n")
        .replace(/\t/g, "    ")
        .split("\n");

    return paragraphs.flatMap(
        (paragraph) =>
            wrapParagraph({
                paragraph,
                font,
                fontSize,
                maxWidth,
            })
    );
}

module.exports = {
    wrapText,
};