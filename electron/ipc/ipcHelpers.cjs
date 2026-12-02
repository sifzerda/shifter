const { ipcMain, dialog, shell } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const { createSenderValidator } = require("./validateSender.cjs");

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "tiff", "tif", "gif", "svg", "avif"];

function createHandlerRegistrar(getWindow) {
    const validate = createSenderValidator(getWindow);
    return (channel, handler) => ipcMain.handle(channel, (event, ...args) => {
        validate(event);
        return handler(event, ...args);
    });
}

function requireAuthorized(paths, filePath, message) {
    if (typeof filePath !== "string" || !path.isAbsolute(filePath)) throw new Error(message);
    const resolved = path.resolve(filePath);
    if (!paths.has(resolved)) throw new Error(message);
    return resolved;
}

function registerOutputHandlers(handle, paths, openChannel, showChannel, message) {
    handle(openChannel, async (_event, filePath) => {
        const error = await shell.openPath(requireAuthorized(paths, filePath, message));
        if (error) throw new Error(error);
    });
    handle(showChannel, (_event, filePath) => {
        shell.showItemInFolder(requireAuthorized(paths, filePath, message));
    });
}

async function pickFiles(window, { title, name, extensions, multiple = false }) {
    const result = await dialog.showOpenDialog(window, {
        ...(title ? { title } : {}),
        properties: multiple ? ["openFile", "multiSelections"] : ["openFile"],
        filters: [{ name, extensions }],
    });
    return result.canceled ? [] : result.filePaths;
}

async function pickFolder(window, title) {
    const result = await dialog.showOpenDialog(window, {
        ...(title ? { title } : {}),
        properties: ["openDirectory", "createDirectory"],
    });
    return result.canceled ? null : result.filePaths[0];
}

async function describeFile(filePath) {
    const stats = await fs.stat(filePath);
    if (!stats.isFile()) return null;
    return { path: filePath, name: path.basename(filePath), size: stats.size };
}

function progressReporter(event, channel, payload = (progress) => progress) {
    let previous;
    return (progress) => {
        if (event.sender.isDestroyed() || (typeof progress === "number" && Object.is(progress, previous))) return;
        event.sender.send(channel, payload(progress));
        previous = progress;
    };
}

module.exports = {
    IMAGE_EXTENSIONS, createHandlerRegistrar, requireAuthorized,
    registerOutputHandlers, pickFiles, pickFolder, describeFile, progressReporter,
};
