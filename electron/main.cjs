// electron/main.cjs

const { app, BrowserWindow } = require("electron");
const path = require("node:path");
const { describeConverterFiles, getConverterInputExtensions } = require("./ipc/converterFiles.cjs");
const { createHandlerRegistrar, pickFiles, pickFolder } = require("./ipc/ipcHelpers.cjs");
const { registerConversionHandlers, authorizeFiles, authorizeFolder } = require("./ipc/conversionHandlers.cjs");
const { registerPDFHandlers } = require("./ipc/pdfHandlers.cjs");
const { registerPDFEditorHandlers } = require("./ipc/pdfEditorHandlers.cjs");

const isDev = !app.isPackaged && process.env.NODE_ENV === "development";

let mainWindow;

/* -------------------- CREATE WINDOW -------------------- */

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,

        minWidth: 850,
        minHeight: 600,

        title: "File Converter",
        icon: path.join(__dirname, app.isPackaged ? "../dist/favicon.ico" : "../public/favicon.ico"),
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

/* -------------------- IPC HANDLERS -------------------- */

function registerHandlers() {
    const handle = createHandlerRegistrar(() => mainWindow);

    handle("app:get-version", () => app.getVersion());

    async function importFiles(paths) {
        const result = await describeConverterFiles(paths);
        authorizeFiles(result.files.map((file) => file.path));
        return result;
    }

    /* -------------------- SELECT FILES -------------------- */

    handle("files:select", async () => {
        const paths = await pickFiles(mainWindow, {
            title: "Select files to convert",
            multiple: true,
            name: "Supported files",

            extensions: await getConverterInputExtensions(),
        });

        return (await importFiles(paths)).files;
    });

    /* -------------------- DROPPED FILES -------------------- */

    handle("files:drop", (_event, paths) => importFiles(paths));

    /* -------------------- OUTPUT FOLDER -------------------- */

    handle("files:select-output", async () => {
        const folder = await pickFolder(mainWindow, "Select output folder");

        if (!folder) return null;

        authorizeFolder(folder);

        return folder;
    });
}

/* -------------------- APPLICATION LIFECYCLE -------------------- */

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