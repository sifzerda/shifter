// electron/ipc/pdfEditorHandlers.cjs

const { IMAGE_EXTENSIONS, createHandlerRegistrar, registerOutputHandlers, pickFiles } = require("./ipcHelpers.cjs");

const { app, dialog } = require("electron");
const { prepareImage } = require("../pdf/editor/prepareImage.cjs");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { exportPDF } = require("../pdf/editor/exportPDF.cjs");

const { createSignatureLibrary } = require("../pdf/editor/signatureLibrary.cjs");

const { readProject, writeProject, replaceProject } = require("../pdf/editor/projectFile.cjs");

const MAX_PDF_SIZE = 100 * 1024 * 1024;

function registerPDFEditorHandlers(
    getMainWindow
) {
    const documents = new Map();
    const savedFiles = new Set();

    let saving = false;

    const handle = createHandlerRegistrar(getMainWindow);
    const { createRecoveryFile } = require("../pdf/editor/recoveryFile.cjs");
    const recovery = createRecoveryFile(path.join(app.getPath("userData"), "pdf-recovery"));
    handle("pdf-editor:recovery-status", () => recovery.status());
    handle("pdf-editor:recovery-discard", () => recovery.discard());
    handle("pdf-editor:recovery-save", (_event, request) => {
        const source = documents.get(request?.documentId);
        if (!source || saving) throw new Error("Document unavailable for recovery.");
        return recovery.save(request.documentId, source.bytes, source.name, request);
    });
    handle("pdf-editor:recovery-open", async () => {
        const id = randomUUID();
        const project = await recovery.restore(id);
        if (!project) return null;
        try {
            await require("../pdf/signatureProtection.cjs").assertSafePDFBytes(project.bytes);
        } catch (error) {
            await recovery.release(id);
            throw error;
        }
        documents.set(id, { bytes: project.bytes, name: project.name,
            filePath: path.join(app.getPath("documents"), path.basename(project.name)), recovered: true });
        return { id, name: project.name, size: project.bytes.length,
            data: new Uint8Array(project.bytes), project: project.state };
    });

    // A single in-memory source snapshot, never a renderer-supplied path.
    let formSession = null;
    let formBusy = false;
    handle("pdf-editor:inspect-form", async () => {
        if (formBusy) throw new Error("A form operation is running.");
        formBusy = true;
        try {
            const [source] = await pickFiles(getMainWindow(), { title: "Open existing PDF form", name: "PDF", extensions: ["pdf"] });
            if (!source) return null;
            const { inspectForm } = require("../pdf/editor/existingForms.cjs");
            const { bytes, fields } = await inspectForm(source);
            const id = randomUUID();
            formSession = { id, source, bytes };
            return { id, name: path.basename(source), fields };
        } finally { formBusy = false; }
    });
    handle("pdf-editor:close-form", (_event, id) => {
        if (!formBusy && formSession?.id === id) formSession = null;
    });
    handle("pdf-editor:fill-form", async (_event, request) => {
        if (formBusy || !formSession || formSession.id !== request?.id) throw new Error("Open a PDF form first.");
        formBusy = true;
        try {
            const { source, bytes } = formSession;
            const result = await dialog.showSaveDialog(getMainWindow(), {
                title: "Save filled PDF as a new copy",
                defaultPath: path.join(path.dirname(source), `${path.parse(source).name}-filled.pdf`),
                filters: [{ name: "PDF", extensions: ["pdf"] }],
            });
            if (result.canceled || !result.filePath) return null;
            const outputPath = /\.pdf$/i.test(result.filePath) ? result.filePath : `${result.filePath}.pdf`;
            const { saveFilledForm } = require("../pdf/editor/existingForms.cjs");
            const output = await saveFilledForm(bytes, request.changes, outputPath);
            savedFiles.add(path.resolve(output.path));
            return output;
        } finally { formBusy = false; }
    });

    let signing = false;
    handle("pdf-editor:sign-certificate", async (_event, request) => {
        if (signing) throw new Error("A signing operation is already running.");
        const { validateSigningRequest, readLimited, signPDF, writeNewFile } = require("../pdf/editor/digitalSigning.cjs");
        const settings = validateSigningRequest(request);
        signing = true;
        let certificate;
        try {
            const [source] = await pickFiles(getMainWindow(), { title: "Choose the finished PDF to sign", name: "PDF", extensions: ["pdf"] });
            if (!source) return null;
            const [cert] = await pickFiles(getMainWindow(), { title: "Choose signing certificate", name: "PKCS#12 certificate", extensions: ["p12", "pfx"] });
            if (!cert) return null;
            const result = await dialog.showSaveDialog(getMainWindow(), {
                title: "Sign PDF and save a new copy",
                defaultPath: path.join(path.dirname(source), `${path.parse(source).name}-signed.pdf`),
                filters: [{ name: "PDF", extensions: ["pdf"] }],
            });
            if (result.canceled || !result.filePath) return null;
            const outputPath = /\.pdf$/i.test(result.filePath) ? result.filePath : `${result.filePath}.pdf`;
            const pdf = await readLimited(source, MAX_PDF_SIZE);
            certificate = await readLimited(cert, 5 * 1024 * 1024);
            const signed = await signPDF(pdf, certificate, settings);
            const output = await writeNewFile(outputPath, signed);
            savedFiles.add(path.resolve(output.path));
            return output;
        } finally {
            certificate?.fill(0);
            settings.password = "";
            signing = false;
        }
    });

    const library = createSignatureLibrary(path.join(app.getPath("userData"), "signature-library"));
    handle("pdf-editor:signatures-list", () => library.list());
    handle("pdf-editor:signatures-save", (_event, request) => library.save(request));
    handle("pdf-editor:signatures-update", (_event, request) => library.update(request));

    handle(
        "pdf-editor:open",
        async (event) => {

            const [selected] = await pickFiles(getMainWindow(), {
                title: "Open PDF document", name: "PDF Documents", extensions: ["pdf"],
            });
            if (!selected) return null;
            const filePath = await fs.realpath(selected);
            const stats = await fs.stat(filePath);

            if (
                !stats.isFile() ||
                path.extname(filePath).toLowerCase() !== ".pdf"
            ) {
                throw new Error("Invalid PDF document.");
            }

            if (stats.size > MAX_PDF_SIZE) {
                throw new Error("PDF exceeds the current 100 MB limit.");
            }

            const bytes = await fs.readFile(filePath);

            if (bytes.length > MAX_PDF_SIZE) {
                throw new Error("PDF exceeds the current 100 MB limit.");
            }

            await require("../pdf/signatureProtection.cjs").assertSafePDFBytes(bytes);

            const documentId = randomUUID();

            documents.set(documentId, {
                filePath,
                bytes,
                name: path.basename(filePath),
            });

            return {
                id: documentId,
                name: path.basename(filePath),
                size: bytes.length,
                data: new Uint8Array(bytes),
            };
        }
    );

    handle("pdf-editor:open-project", async () => {
        const [selected] = await pickFiles(getMainWindow(), {
            title: "Open Shifter project", name: "Shifter Projects", extensions: ["shifter"],
        });
        if (!selected) return null;
        const filePath = await fs.realpath(selected);
        if (path.extname(filePath).toLowerCase() !== ".shifter") throw new Error("Invalid project extension.");
        const project = await readProject(filePath);
        await require("../pdf/signatureProtection.cjs").assertSafePDFBytes(project.bytes);
        const id = randomUUID();
        documents.set(id, { filePath, bytes: project.bytes, name: project.name, projectPath: filePath, projectFingerprint: project.fingerprint });
        return { id, name: project.name, size: project.bytes.length,
            data: new Uint8Array(project.bytes), project: project.state, projectPath: filePath };
    });

    handle("pdf-editor:save-project", async (_event, request) => {
        if (saving) throw new Error("A save operation is already running.");
        const source = documents.get(request?.documentId);
        if (!source) throw new Error("The source document is no longer available.");
        saving = true;
        try {
            const name = source.name || path.basename(source.filePath);
            if (request.saveAs !== true && source.projectPath) {
                const result = await replaceProject(source.projectPath, source.bytes, name, request, source.projectFingerprint);
                source.projectFingerprint = result.fingerprint;
                await recovery.clear(request.documentId).catch(error => console.error("Recovery cleanup failed:", error));
                return { path: result.path };
            }
            const result = await dialog.showSaveDialog(getMainWindow(), {
                title: "Save editable project as a new file",
                defaultPath: source.projectPath || path.join(path.dirname(source.filePath), `${path.parse(source.filePath).name}-project.shifter`),
                filters: [{ name: "Shifter Projects", extensions: ["shifter"] }],
            });
            if (result.canceled || !result.filePath) return null;
            const outputPath = path.extname(result.filePath).toLowerCase() === ".shifter"
                ? result.filePath : `${result.filePath}.shifter`;
            try {
                const result = await writeProject(outputPath, source.bytes, name, request);
                source.projectPath = await fs.realpath(result.path);
                source.projectFingerprint = result.fingerprint;
                await recovery.clear(request.documentId).catch(error => console.error("Recovery cleanup failed:", error));
                return { path: source.projectPath };
            } catch (error) {
                if (error.code === "EEXIST") throw new Error("This project already exists. Choose a new filename.");
                throw error;
            }
        } finally { saving = false; }
    });

    handle("pdf-editor:close",
        async (event, documentId, discardRecovery = false) => {
            documents.delete(documentId);
            if (discardRecovery) await recovery.clear(documentId);
            else await recovery.release(documentId);
        }
    );

    handle(
        "pdf-editor:select-image",
        async (event) => {

            const [selected] = await pickFiles(getMainWindow(), {
                title: "Select image", name: "Images", extensions: IMAGE_EXTENSIONS,
            });
            if (!selected) return null;
            const filePath = await fs.realpath(selected);

            return prepareImage(filePath);
        }
    );

    handle(
        "pdf-editor:save",
        async (event, request) => {

            if (saving) {
                throw new Error("A PDF save operation is already running.");
            }

            const source = documents.get(request.documentId);

            if (!source) {
                throw new Error("The source document is no longer available.");
            }

            saving = true;

            try {
                const basename = path.parse(source.filePath).name;
                const result = await dialog.showSaveDialog(
                    getMainWindow(),
                    {
                        title: "Save edited PDF",
                        defaultPath: path.join(path.dirname(source.filePath), `${basename}-edited.pdf`),
                        filters: [
                            {
                                name: "PDF Documents",
                                extensions: ["pdf"],
                            },
                        ],
                    }
                );

                if (result.canceled) {
                    return null;
                }

                let outputPath = result.filePath;

                if (
                    path.extname(outputPath).toLowerCase() !== ".pdf"
                ) {
                    outputPath += ".pdf";
                }

                const output = await exportPDF({
                    sourceBytes: source.bytes,
                    outputPath,
                    pages: request.pages,
                    objects: request.objects ?? [],
                    assets: request.assets ?? [],
                });

                savedFiles.add(path.resolve(output.path));

                return output;
            } finally {
                saving = false;
            }
        }
    );

    registerOutputHandlers(handle, savedFiles, "pdf-editor:open-output",
        "pdf-editor:show-output", "Unauthorised output file.");
}

module.exports = {
    registerPDFEditorHandlers,
};