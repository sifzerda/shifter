
// electron/main.cjs

const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { IMAGE_EXTENSIONS, createHandlerRegistrar, pickFiles, pickFolder, describeFile } = require("./ipc/ipcHelpers.cjs");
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
    const handle = createHandlerRegistrar(() => mainWindow);
    handle("app:get-version", (event) => {
        return app.getVersion();
    });

    // native file selection handler
    handle("files:select", async (event) => {
        const paths = await pickFiles(mainWindow, {
            title: "Select files to convert",
            multiple: true,
            name: "Supported files",
            extensions: [
                ...IMAGE_EXTENSIONS,
                "mp3", "wav", "flac", "aac", "ogg", "m4a", "wma", "aiff", "aif", "opus",
                "mp4", "webm", "avi", "mov", "mkv", "mpeg", "mpg", "wmv",
                "pdf", "docx", "txt", "rtf", "odt", "html", "htm", "md", "markdown",
            ],
        });
        const files = (await Promise.all(paths.map(describeFile))).filter(Boolean);
        authorizeFiles(files.map((file) => file.path));
        return files.map((file) => ({
            ...file,
            extension: path.extname(file.path).slice(1).toLowerCase(),
        }));
    });

    handle("files:select-output", async (event) => {
        const folder = await pickFolder(mainWindow, "Select output folder");
        if (!folder) return null;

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
