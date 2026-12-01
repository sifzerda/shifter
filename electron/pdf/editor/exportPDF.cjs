// electron/pdf/editor/exportPDF.cjs

const fs = require("node:fs/promises");
const path = require("node:path");

const {
    PDFDocument,
    degrees,
    StandardFonts,
} = require("pdf-lib");

const {
    drawObjects,
} = require("./drawObjects.cjs");

const { addFormField } = require("./formFields.cjs");

const MAX_OBJECTS = 5000;
const MAX_ASSETS = 200;
const MAX_TOTAL_ASSET_SIZE = 100 * 1024 * 1024;

function createAssetRegistry(assets) {
    if (
        !Array.isArray(assets) ||
        assets.length > MAX_ASSETS
    ) {
        throw new Error(
            "Invalid number of image assets."
        );
    }

    const registry = new Map();

    let totalSize = 0;

    for (const asset of assets) {
        if (
            !asset ||
            typeof asset.id !== "string" ||
            !asset.id ||
            registry.has(asset.id) ||
            typeof asset.dataUrl !== "string" ||
            !asset.dataUrl.startsWith(
                "data:image/png;base64,"
            )
        ) {
            throw new Error(
                "Invalid image asset."
            );
        }

        totalSize += Buffer.byteLength(
            asset.dataUrl,
            "utf8"
        );

        if (totalSize > MAX_TOTAL_ASSET_SIZE) {
            throw new Error(
                "Combined image assets exceed the size limit."
            );
        }

        registry.set(asset.id, asset);
    }

    return registry;
}

async function exportPDF({
    sourceBytes,
    outputPath,

    pages,

    objects = [],
    assets = [],
}) {
    const source = await PDFDocument.load(
        sourceBytes, { updateMetadata: false, throwOnInvalidObject: true }
    );

    if (
        !Array.isArray(pages) ||
        !pages.length
    ) {
        throw new Error(
            "The PDF must contain at least one page."
        );
    }

    if (
        !Array.isArray(objects) ||
        objects.length > MAX_OBJECTS
    ) {
        throw new Error(
            "Invalid number of editing objects."
        );
    }

    const sourcePageCount =
        source.getPageCount();

    const usedIndices = new Set();

    const pageIds = new Set();

    for (const page of pages) {
        if (
            typeof page.id !== "string" ||
            !page.id ||
            pageIds.has(page.id)
        ) {
            throw new Error(
                "Invalid page identifier."
            );
        }

        pageIds.add(page.id);

        if (
            !Number.isInteger(page.sourceIndex) ||
            page.sourceIndex < 0 ||
            page.sourceIndex >= sourcePageCount
        ) {
            throw new Error(
                "Invalid source page index."
            );
        }

        if (
            usedIndices.has(page.sourceIndex)
        ) {
            throw new Error(
                "Duplicate pages are not supported yet."
            );
        }

        usedIndices.add(page.sourceIndex);

        if (
            ![0, 90, 180, 270].includes(
                page.rotation
            )
        ) {
            throw new Error(
                "Invalid page rotation."
            );
        }
    }

    const objectsByPage = new Map();

    for (const object of objects) {
        if (
            !object ||
            !pageIds.has(object.pageId)
        ) {
            throw new Error(
                "Editing object has an invalid page."
            );
        }

        if (
            !objectsByPage.has(object.pageId)
        ) {
            objectsByPage.set(
                object.pageId,
                []
            );
        }

        objectsByPage.get(
            object.pageId
        ).push(object);
    }

    require("./existingForms.cjs").assertUnsigned(source, require("pdf-lib"), sourceBytes);
    require("./inkObject.cjs").validateInkBudget(objects);
    const hasFields = objects.some(o => o.type === "form");
    if (source.getForm().getFields().length) {
        throw new Error("This PDF contains existing form fields. Use Fill existing PDF forms in PDF Tools to preserve them.");
    }
    const output = await PDFDocument.create();
    const form = hasFields ? output.getForm() : null;
    const formFont = hasFields ? await output.embedFont(StandardFonts.Helvetica) : null;

    const fontCache = new Map();
    const imageCache = new Map();
    const assetRegistry = createAssetRegistry(assets);

    const copiedPages = await output.copyPages(
        source,

        pages.map(
            (page) => page.sourceIndex
        )
    );

    for (
        let index = 0;
        index < copiedPages.length;
        index++
    ) {
        const page = copiedPages[index];

        const pageState = pages[index];

        output.addPage(page);

        const originalRotation =
            page.getRotation().angle;

        // Objects use original PDF coordinates.
        // Draw them before applying additional rotation.

        await drawObjects({
            document: output,

            page,

            objects:
                (objectsByPage.get(pageState.id) || []).filter(object => object.type !== "form"),

            fontCache,

            assets: assetRegistry,

            imageCache,
        });

        if (form) {
            for (const object of objectsByPage.get(pageState.id) || []) {
                if (object.type === "form") addFormField(form, page, object, formFont);
            }
        }

        const rotation =
            (
                (
                    originalRotation +
                    pageState.rotation
                ) % 360 + 360
            ) % 360;

        page.setRotation(
            degrees(rotation)
        );
    }

    output.setCreator("Shifter");

    output.setProducer(
        "Shifter PDF Editor"
    );

    if (form) form.updateFieldAppearances(formFont);
    const bytes = await output.save();

    const handle = await fs.open(
        outputPath,
        "wx"
    );

    try {
        await handle.writeFile(bytes);
    } catch (error) {
        await handle.close().catch(() => { });

        await fs.unlink(outputPath).catch(() => { });

        throw error;
    }

    await handle.close();

    return {
        path: outputPath,

        name: path.basename(outputPath),

        size: bytes.length,

        pageCount: output.getPageCount(),
    };
}

module.exports = {
    exportPDF,
};