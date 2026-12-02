const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { checkCancelled, currentSignal } = require('../utils/cancellation.cjs');
const { runProcess } = require('../utils/runProcess.cjs');
const { loadPDFBytes } = require('../converters/documents/pdfConverter.cjs');
const { getPageRange } = require('../utils/pageRange.cjs');
const { withReservedOutput } = require('../utils/outputPath.cjs');
const { assertSafeRewrite } = require('./signatureProtection.cjs');

const LANGUAGES = ['eng', 'fra', 'deu', 'spa', 'ita', 'por', 'rus', 'ell', 'vie', 'chi_sim', 'jpn'];
function validateOCR(settings = {}) {
    const language = settings.ocrLanguage ?? 'eng';
    const format = settings.ocrFormat ?? 'pdf';
    const dpi = Number(settings.ocrDpi ?? 300);
    if (!LANGUAGES.includes(language)) throw new Error('Unsupported OCR language.');
    if (!['pdf', 'txt'].includes(format)) throw new Error('Unsupported OCR output.');
    if (![150, 200, 300].includes(dpi)) throw new Error('Invalid OCR resolution.');
    return { language, format, dpi };
}

async function findTesseract() {
    const exe = process.platform === 'win32' ? 'tesseract.exe' : 'tesseract';
    const roots = [process.resourcesPath && path.join(process.resourcesPath, 'resources', 'tesseract'),
        path.resolve(__dirname, '../../resources/tesseract'),
        process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Tesseract-OCR')].filter(Boolean);
    for (const root of roots) {
        const executable = path.join(root, exe);
        if (await fs.stat(executable).then(s => s.isFile(), () => false)) {
            return { executable, args: ['--tessdata-dir', path.join(root, 'tessdata')] };
        }
    }
    // On Windows avoid searching the current directory for an executable.
    if (process.platform === 'win32') throw new Error('Install Tesseract in Program Files or bundle it in resources/tesseract.');
    return { executable: exe, args: [] };
}

async function recognizePage(engine, input, output, options) {
    await runProcess(engine.executable, [input, output, ...engine.args, '-l', options.language,
        '--dpi', String(options.dpi), options.format], { timeout: 180000 });
    return fs.readFile(`${output}.${options.format}`);
}

async function ocrPDF({ inputPaths, outputFolder, settings = {}, onProgress = () => {} }) {
    checkCancelled();
    const options = validateOCR(settings);
    const inputStats = await fs.stat(inputPaths[0]);
    if (inputStats.size > 100 * 1024 * 1024) throw new Error('OCR input exceeds 100 MB.');
    const engine = await findTesseract();
    const { stdout } = await runProcess(engine.executable, [...engine.args, '--list-langs'], { timeout: 15000 });
    if (!stdout.split(/\r?\n/).map(s => s.trim()).includes(options.language)) {
        throw new Error(`Install Tesseract language data for ${options.language}.`);
    }
    const lib = require('pdf-lib');
    const source = await fs.readFile(inputPaths[0]);
    if (source.length > 100 * 1024 * 1024) throw new Error('OCR input exceeds 100 MB.');
    if (options.format === 'pdf') {
        const parsed = await lib.PDFDocument.load(source, { updateMetadata: false, throwOnInvalidObject: true });
        assertSafeRewrite(parsed, lib, { bytes: source, rejectXFA: true });
        if (parsed.getForm().getFields().length) throw new Error('Searchable OCR output would flatten interactive forms. Use text output instead.');
    }
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'shifter-ocr-'));
    let task;
    try {
        task = await loadPDFBytes(source);
        const doc = await task.promise;
        const { first, last } = getPageRange(settings, doc.numPages);
        const total = last - first + 1;
        if (total > 100) throw new Error('OCR supports up to 100 pages per job.');
        const result = options.format === 'pdf' ? await lib.PDFDocument.create() : null;
        const texts = [];
        let bytes = 0;
        for (let n = first; n <= last; n++) {
            checkCancelled();
            const page = await doc.getPage(n);
            let canvas;
            const image = path.join(temp, 'page.png');
            const output = path.join(temp, 'recognized');
            try {
                const viewport = page.getViewport({ scale: options.dpi / 72 });
                const w = Math.ceil(viewport.width), h = Math.ceil(viewport.height);
                if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w <= 0 || h <= 0 || w * h > 25_000_000) {
                    throw new Error(`Page ${n} is too large. Reduce OCR resolution.`);
                }
                canvas = doc.canvasFactory.create(w, h);
                checkCancelled();
                const render = page.render({ canvas: canvas.canvas, canvasContext: canvas.context, viewport, background: '#ffffff' });
                const signal = currentSignal();
                const cancelRender = () => render.cancel();
                signal?.addEventListener('abort', cancelRender, { once: true });
                try { await render.promise; } catch (error) { checkCancelled(); throw error; }
                finally { signal?.removeEventListener('abort', cancelRender); }
                checkCancelled();
                await fs.writeFile(image, canvas.canvas.toBuffer('image/png'));
                const data = await recognizePage(engine, image, output, options);
                bytes += data.length;
                if (bytes > 150 * 1024 * 1024) throw new Error('OCR output exceeds 150 MB. Select fewer pages.');
                if (result) {
                    const one = await lib.PDFDocument.load(data);
                    if (one.getPageCount() !== 1) throw new Error('Unexpected OCR page count.');
                    const [copy] = await result.copyPages(one, [0]);
                    result.addPage(copy);
                } else texts.push(data.toString('utf8'));
                onProgress(Math.min(99, Math.round((n - first + 1) / total * 100)));
            } finally {
                if (canvas) doc.canvasFactory.destroy(canvas);
                page.cleanup();
                await Promise.allSettled([fs.unlink(image), fs.unlink(`${output}.${options.format}`)]);
            }
        }
        checkCancelled();
        const data = result ? await result.save() : Buffer.from(texts.join('\n\n'), 'utf8');
        const name = settings.filename || `${path.parse(inputPaths[0]).name}-ocr`;
        return [await withReservedOutput(path.join(outputFolder, `${name}.pdf`), outputFolder, options.format, async file => {
            await fs.writeFile(file, data);
            return { path: file, name: path.basename(file), size: data.length, pageCount: total };
        })];
    } finally {
        try { await task?.destroy(); } finally { await fs.rm(temp, { recursive: true, force: true }); }
    }
}
module.exports = { validateOCR, findTesseract, recognizePage, ocrPDF };
