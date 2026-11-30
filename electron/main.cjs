
// electron/main.cjs

const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("node:path");
const { createSenderValidator } = require("./ipc/validateSender.cjs");
const fs = require("node:fs/promises");
const {
    registerConversionHandlers,
    authorizeFiles,
    authorizeFolder,
} = require("./ipc/conversionHandlers.cjs");
const {
    registerPDFHandlers,
} = require("./ipc/pdfHandlers.cjs");
const {
    registerPDFEditorHandlers,
} = require("./ipc/pdfEditorHandlers.cjs");

const isDev = !app.isPackaged && process.env.NODE_ENV === "development";

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,

        minWidth: 850,
        minHeight: 600,

        title: "File Converter",
        backgroundColor: "#09090b",
        autoHideMenuBar: true,

        webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: true,
        },
    });

    mainWindow.webContents.setWindowOpenHandler(() => ({
        action: "deny",
    }));

    mainWindow.webContents.on("will-navigate", (event) => {
        event.preventDefault();
    });

    if (isDev) {
        mainWindow.loadURL("http://127.0.0.1:5173");
    } else {
        mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
    }

    mainWindow.on("closed", () => {
        mainWindow = null;
    });
}

function registerHandlers() {
    const validateSender = createSenderValidator(() => mainWindow);
    ipcMain.handle("app:get-version", (event) => {
        validateSender(event);
        return app.getVersion();
    });

    // native file selection handler
    ipcMain.handle("files:select", async (event) => {
        validateSender(event);
        const result = await dialog.showOpenDialog(mainWindow, {
            title: "Select files to convert",
            properties: ["openFile", "multiSelections"],

            filters: [
                {
                    name: "Supported files",
                    extensions: [
                        "png", "jpg", "jpeg", "webp", "gif", "tiff", "tif", "svg", "avif",
                        "mp3", "wav", "flac", "aac", "ogg", "m4a", "wma", "aiff", "aif", "opus",
                        "mp4", "webm", "avi", "mov", "mkv", "mpeg", "mpg", "wmv",
                        "pdf", "docx", "txt", "rtf", "odt", "html", "htm", "md", "markdown",
                    ],
                },
            ],
        });

        if (result.canceled) return [];
        authorizeFiles(result.filePaths);

        return Promise.all(
            result.filePaths.map(async (filePath) => {
                const stats = await fs.stat(filePath);

                return {
                    path: filePath,
                    name: path.basename(filePath),
                    extension: path.extname(filePath)
                        .slice(1)
                        .toLowerCase(),
                    size: stats.size,
                };
            })
        );
    });

    ipcMain.handle("files:select-output", async (event) => {
        validateSender(event);
        const result = await dialog.showOpenDialog(mainWindow, {
            title: "Select output folder",
            properties: ["openDirectory", "createDirectory"],
        });

        if (result.canceled) return null;

        const folder = result.filePaths[0];

        authorizeFolder(folder);

        return folder;
    });
}

app.whenReady().then(() => {
    registerHandlers();
    registerConversionHandlers(() => mainWindow);
    createWindow();
    registerPDFHandlers(() => mainWindow);
    registerPDFEditorHandlers(() => mainWindow);

    app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
