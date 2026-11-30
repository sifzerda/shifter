// electron/converters/documents/printToPDF.cjs

const {
  BrowserWindow,
  session,
} = require("electron");

const fs = require("node:fs/promises");

const {
  randomUUID,
} = require("node:crypto");

const {
  sanitizeDocumentHTML,
} = require("./htmlConverter.cjs");

const PAGE_SIZES = [
  "A3",
  "A4",
  "A5",
  "Letter",
  "Legal",
];

function clamp(value, min, max, fallback) {
  const number = Number(value);

  return Number.isFinite(number)
    ? Math.max(min, Math.min(max, number))
    : fallback;
}

function createPrintableHTML(
  html,
  settings
) {
  const body = sanitizeDocumentHTML(html);

  const fontSize = clamp(
    settings.fontSize,
    8,
    36,
    12
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">

  <meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; img-src data:; style-src 'unsafe-inline';">

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      font-family: Arial, sans-serif;
      font-size: ${fontSize}pt;
      line-height: 1.5;
      color: #111111;
      background: #ffffff;
      overflow-wrap: anywhere;
    }

    h1, h2, h3, h4 {
      break-after: avoid;
    }

    img {
      max-width: 100%;
      height: auto;
    }

    table {
      border-collapse: collapse;
      width: 100%;
      margin: 16px 0;
    }

    td, th {
      border: 1px solid #cccccc;
      padding: 8px;
      text-align: left;
    }

    th {
      background: #eeeeee;
    }

    tr, img {
      break-inside: avoid;
    }

    pre {
      white-space: pre-wrap;
      background: #f5f5f5;
      padding: 12px;
    }

    blockquote {
      border-left: 3px solid #aaaaaa;
      margin-left: 0;
      padding-left: 16px;
    }
  </style>
</head>
<body>
${body}
</body>
</html>`;
}

async function printHTMLToPDF({
  html,
  outputPath,
  settings = {},
}) {
  const partition =
    `document-print-${randomUUID()}`;

  const isolatedSession =
    session.fromPartition(partition, {
      cache: false,
    });

  // Block external resource access.
  isolatedSession.webRequest.onBeforeRequest(
    (details, callback) => {
      callback({
        cancel:
          !details.url.startsWith("data:"),
      });
    }
  );

  isolatedSession.setPermissionRequestHandler(
    (_contents, _permission, callback) => {
      callback(false);
    }
  );

  const window = new BrowserWindow({
    show: false,

    width: 1000,
    height: 1200,

    webPreferences: {
      session: isolatedSession,

      nodeIntegration: false,

      contextIsolation: true,

      sandbox: true,

      javascript: false,

      webSecurity: true,

      devTools: false,
    },
  });

  window.webContents.setWindowOpenHandler(
    () => ({
      action: "deny",
    })
  );

  window.webContents.on(
    "will-navigate",
    (event) => {
      event.preventDefault();
    }
  );

  try {
    const document = createPrintableHTML(
      html,
      settings
    );

    const url =
      "data:text/html;charset=utf-8;base64," +
      Buffer.from(document).toString("base64");

    await window.loadURL(url);

    const pageSize = PAGE_SIZES.includes(
      settings.pageSize
    )
      ? settings.pageSize
      : "A4";

    const margin = clamp(
      settings.margin,
      0,
      40,
      20
    );

    // Electron printToPDF margins use inches.
    const inches = margin / 25.4;

    const pdf = await window.webContents
      .printToPDF({
        pageSize,

        landscape:
          settings.orientation === "landscape",

        printBackground: true,

        margins: {
          top: inches,
          bottom: inches,
          left: inches,
          right: inches,
        },
      });

    await fs.writeFile(
      outputPath,
      pdf
    );

    return outputPath;
  } finally {
    if (!window.isDestroyed()) {
      window.destroy();
    }

    isolatedSession.webRequest
      .onBeforeRequest(null);

    await isolatedSession
      .clearStorageData()
      .catch(() => {});
  }
}

module.exports = {
  printHTMLToPDF,
};