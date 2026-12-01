// electron/pdf/editor/drawObjects.cjs
const {
    drawImageObject,
} = require("./drawImageObject.cjs");
const {
    wrapText,
} = require("./wrapText.cjs");
const {
    StandardFonts,
    rgb,

    LineCapStyle,
    BlendMode,

    concatTransformationMatrix,
    pushGraphicsState,
    popGraphicsState,

    rectangle,
    clip,
    endPath,
} = require("pdf-lib");

const fs = require("node:fs/promises");
const path = require("node:path");
const { assertFontCoverage } = require("./fontCoverage.cjs");

const { getRotationMatrix } = require("./objectRotation.cjs");
const { inkPath, validateInkBudget } = require("./inkObject.cjs");

const FONT_MAP = {
    "Noto Sans": ["NotoSans-Regular.ttf", "NotoSans-Bold.ttf", "NotoSans-Italic.ttf", "NotoSans-BoldItalic.ttf"],
    Helvetica: [
        StandardFonts.Helvetica,
        StandardFonts.HelveticaBold,
        StandardFonts.HelveticaOblique,
        StandardFonts.HelveticaBoldOblique,
    ],

    Times: [
        StandardFonts.TimesRoman,
        StandardFonts.TimesRomanBold,
        StandardFonts.TimesRomanItalic,
        StandardFonts.TimesRomanBoldItalic,
    ],

    Courier: [
        StandardFonts.Courier,
        StandardFonts.CourierBold,
        StandardFonts.CourierOblique,
        StandardFonts.CourierBoldOblique,
    ],
};

const MARK_PATHS = {
    check: [
        [
            [0.12, 0.50],
            [0.40, 0.80],
        ],
        [
            [0.40, 0.80],
            [0.88, 0.15],
        ],
    ],

    cross: [
        [
            [0.16, 0.16],
            [0.84, 0.84],
        ],
        [
            [0.84, 0.16],
            [0.16, 0.84],
        ],
    ],
};

function clamp(value, min, max, fallback) {
    const number = Number(value);

    return Number.isFinite(number)
        ? Math.max(
            min,
            Math.min(max, number)
        )
        : fallback;
}

function parseColor(value) {
    if (
        typeof value !== "string" ||
        !/^#[0-9a-f]{6}$/i.test(value)
    ) {
        return rgb(0, 0, 0);
    }

    return rgb(
        parseInt(value.slice(1, 3), 16) / 255,

        parseInt(value.slice(3, 5), 16) / 255,

        parseInt(value.slice(5, 7), 16) / 255
    );
}

function getPosition(object) {
    return {
        x: object.pdfLeft + object.x,

        y: object.pdfTop -
            object.y -
            object.height,

        width: object.width,

        height: object.height,
    };
}

function getFontName(object) {
    const fonts =
        Object.hasOwn(
            FONT_MAP,
            object.fontFamily
        )
            ? FONT_MAP[object.fontFamily]
            : FONT_MAP.Helvetica;

    const index =
        Number(Boolean(object.bold)) +
        Number(Boolean(object.italic)) * 2;

    return fonts[index];
}

async function getFont(
    document,
    fontCache,
    object
) {
    const fontName = getFontName(object);

    if (!fontCache.has(fontName)) {
        let source = fontName;
        const custom = fontName.endsWith(".ttf");
        if (custom) {
            document.registerFontkit(require("@pdf-lib/fontkit"));
            source = await fs.readFile(path.join(__dirname, "../../../resources/fonts", fontName));
        }
        fontCache.set(fontName, await document.embedFont(source, { subset: custom }));
    }

    return fontCache.get(fontName);
}

const TEXT_ALIGNMENT = {
    left: () => 0,

    center: (width, textWidth) =>
        (width - textWidth) / 2,

    right: (width, textWidth) =>
        width - textWidth,
};

async function drawTextObject({
    document,
    page,
    object,
    fontCache,
}) {
    if (!object.text) return;

    const position = getPosition(object);

    const font = await getFont(
        document,
        fontCache,
        object
    );

    const fontSize = clamp(
        object.fontSize,
        6,
        96,
        12
    );

    const opacity = clamp(
        object.opacity,
        0,
        1,
        1
    );

    const lineHeight = fontSize * 1.2;

    const color = parseColor(
        object.color
    );

    assertFontCoverage(font, object.text, object.fontFamily);

    let lines;

    try {
        lines = wrapText({
            text: object.text,

            font,

            fontSize,

            maxWidth: position.width,
        });
    } catch {
        throw new Error(
            "A text box contains characters unsupported by the selected font."
        );
    }

    const ascent = font.heightAtSize(
        fontSize,
        {
            descender: false,
        }
    );

    const align =
        Object.hasOwn(
            TEXT_ALIGNMENT,
            object.alignment
        )
            ? TEXT_ALIGNMENT[object.alignment]
            : TEXT_ALIGNMENT.left;

    // Clip text to its bounding box.
    page.pushOperators(
        pushGraphicsState(),

        rectangle(
            position.x,
            position.y,
            position.width,
            position.height
        ),

        clip(),

        endPath()
    );

    try {
        for (
            let index = 0;
            index < lines.length;
            index++
        ) {
            const line = lines[index];
            const verticalOffset = index * lineHeight;
            if (
                verticalOffset >= position.height
            ) {
                break;
            }
            let textWidth;

            try {
                textWidth = font.widthOfTextAtSize(
                    line,
                    fontSize
                );
            } catch {
                throw new Error(
                    "A text box contains characters unsupported by the selected font."
                );
            }

            const x =
                position.x +
                align(
                    position.width,
                    textWidth
                );

            const y =
                position.y +
                position.height -
                ascent -
                index * lineHeight;

            if (line) {
                page.drawText(line, {
                    x,
                    y,

                    size: fontSize,

                    font,

                    color,

                    opacity,
                });
            }

            if (
                object.underline &&
                textWidth > 0
            ) {
                const underlineY =
                    y - fontSize * 0.12;

                page.drawLine({
                    start: {
                        x,

                        y: underlineY,
                    },

                    end: {
                        x: x + textWidth,

                        y: underlineY,
                    },

                    thickness: Math.max(
                        0.5,
                        fontSize * 0.06
                    ),

                    color,

                    opacity,
                });
            }
        }
    } finally {
        page.pushOperators(
            popGraphicsState()
        );
    }
}

function drawMarkObject({
    page,
    object,
}) {
    const {
        x,
        y,
        width,
        height,
    } = getPosition(object);

    const color = parseColor(
        object.color
    );

    const thickness = Math.min(
        clamp(
            object.thickness,
            0.5,
            8,
            2
        ),

        width / 3,

        height / 3
    );

    function toPoint([px, py]) {
        return {
            x: x + width * px,

            y: y + height * (1 - py),
        };
    }

    const segments =
        MARK_PATHS[object.type];

    for (const [start, end] of segments) {
        page.drawLine({
            start: toPoint(start),

            end: toPoint(end),

            thickness,

            color,

            lineCap: LineCapStyle.Round,
        });
    }
}

function drawHighlightObject({
    page,
    object,
}) {
    page.drawRectangle({
        ...getPosition(object),

        color: parseColor(
            object.color
        ),

        opacity: clamp(
            object.opacity,
            0.1,
            0.8,
            0.4
        ),

        blendMode: BlendMode.Multiply,

        borderWidth: 0,
    });
}

function drawInkObject({ page, object }) {
    page.drawSvgPath(inkPath(object), {
        x: object.pdfLeft + object.x,
        y: object.pdfTop - object.y,
        borderColor: parseColor(object.color),
        borderWidth: object.thickness,
        borderOpacity: object.opacity,
        borderLineCap: LineCapStyle.Round,
    });
}

const { shapePath, isClosedShape } = require("../../../shared/shapeGeometry.js");

function drawShapeObject({ page, object }) {
    page.drawSvgPath(shapePath(object), {
        x: object.pdfLeft + object.x,
        y: object.pdfTop - object.y,
        borderColor: parseColor(object.color),
        borderWidth: object.thickness,
        borderOpacity: object.opacity,
        borderLineCap: LineCapStyle.Round,
        ...(object.filled && isClosedShape(object.shapeKind) && { color: parseColor(object.fillColor), opacity: object.opacity }),
    });
}

const DRAW_HANDLERS = {
    shape: drawShapeObject,
    ink: drawInkObject,
    text: drawTextObject,

    check: drawMarkObject,

    cross: drawMarkObject,

    highlight: drawHighlightObject,

    image: drawImageObject,

    signature: drawImageObject,
};

function validateObject(object) {
    if (
        !object ||
        typeof object !== "object"
    ) {
        throw new Error(
            "Invalid editing object."
        );
    }

    if (
        ["image", "signature"].includes(object.type) &&
        (
            typeof object.assetId !== "string" ||
            !object.assetId
        )
    ) {
        throw new Error(
            "Invalid image asset reference."
        );
    }

    if (!Object.hasOwn(
        DRAW_HANDLERS,
        object.type
    )) {
        throw new Error(
            "Unsupported editing object."
        );
    }

    if (object.rotation !== undefined && !Number.isFinite(object.rotation)) {
        throw new Error("Invalid object rotation.");
    }

    const geometry = [
        object.x,
        object.y,

        object.pdfLeft,
        object.pdfTop,

        object.width,
        object.height,
    ];

    const invalidGeometry = geometry.some(
        (value) =>
            typeof value !== "number" ||
            !Number.isFinite(value) ||
            Math.abs(value) > 100000
    );

    if (invalidGeometry) {
        throw new Error(
            "Invalid object coordinates."
        );
    }

    if (
        object.width <= 0 ||
        object.height <= 0
    ) {
        throw new Error(
            "Invalid object dimensions."
        );
    }

    if (
        object.type === "text" &&
        (
            typeof object.text !== "string" ||
            object.text.length > 10000
        )
    ) {
        throw new Error(
            "Invalid text box content."
        );
    }
}

async function drawObjects({
    document,
    page,
    objects,
    fontCache,
    assets,
    imageCache,
}) {
    validateInkBudget(objects);
    for (const object of objects) {
        validateObject(object);

        const matrix = getRotationMatrix(object);
        if (matrix) page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...matrix));
        try {
            await DRAW_HANDLERS[object.type]({ document, page, object, fontCache, assets, imageCache });
        } finally {
            if (matrix) page.pushOperators(popGraphicsState());
        }
    }
}

module.exports = {
    drawObjects,
};