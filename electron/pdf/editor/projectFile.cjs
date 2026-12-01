const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const fingerprint = bytes => createHash('sha256').update(bytes).digest('hex');

const MAX_PDF = 100 * 1024 * 1024;
const MAX_ASSETS = 100 * 1024 * 1024;
const MAX_PROJECT = 250 * 1024 * 1024;
const PREFIX = 'data:image/png;base64,';
const PNG = Buffer.from([137,80,78,71,13,10,26,10]);
const { validateFormObject } = require('./formFields.cjs');
const { validateInkBudget } = require('./inkObject.cjs');
const TYPES = new Set(['text','check','cross','highlight','image','signature','form','ink','shape']);
const { validateShapeObject } = require('../../../shared/shapeGeometry.js');
const validId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value) && !['__proto__','constructor','prototype'].includes(value);
const finite = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
function check(condition, message) { if (!condition) throw new Error(message); }
function decode(value, limit) {
    check(typeof value === 'string' && value.length <= Math.ceil(limit / 3) * 4 && value.length % 4 === 0, 'Invalid project binary data.');
    const bytes = Buffer.from(value, 'base64');
    check(bytes.length > 0 && bytes.length <= limit && bytes.toString('base64') === value, 'Invalid project binary data.');
    return bytes;
}
function validateState({ pages, objects, assets, activePageId }) {
    check(Array.isArray(pages) && pages.length > 0 && pages.length <= 500, 'Invalid project pages.');
    const pageIds = new Set();
    const indices = new Set();
    for (const p of pages) {
        check(p && validId(p.id) && !pageIds.has(p.id) && Number.isInteger(p.sourceIndex) && finite(p.sourceIndex,0,499) && !indices.has(p.sourceIndex) && [0,90,180,270].includes(p.rotation), 'Invalid project page.');
        pageIds.add(p.id); indices.add(p.sourceIndex);
    }
    check(Array.isArray(assets) && assets.length <= 200, 'Invalid project assets.');
    const assetIds = new Set();
    let total = 0;
    for (const a of assets) {
        check(a && validId(a.id) && !assetIds.has(a.id) && typeof a.dataUrl === 'string' && a.dataUrl.startsWith(PREFIX), 'Invalid project asset.');
        total += a.dataUrl.length;
        check(total <= MAX_ASSETS, 'Project images exceed the size limit.');
        const bytes = decode(a.dataUrl.slice(PREFIX.length), 25 * 1024 * 1024);
        check(bytes.length >= 33 && bytes.subarray(0,8).equals(PNG) && bytes.toString('ascii',12,16) === 'IHDR' && Number.isInteger(a.width) && Number.isInteger(a.height) && finite(a.width,1,4096) && finite(a.height,1,4096) && bytes.readUInt32BE(16) === a.width && bytes.readUInt32BE(20) === a.height, 'Invalid project PNG dimensions.');
        assetIds.add(a.id);
    }
    check(Array.isArray(objects) && objects.length <= 5000, 'Invalid project objects.');
    validateInkBudget(objects);
    const ids = new Set();
    const objectKeys = ['id','pageId','type','x','y','pdfLeft','pdfTop','width','height','rotation','color','opacity','text','fontFamily','fontSize','bold','italic','underline','alignment','thickness','assetId','aspectRatio','lockAspectRatio','fieldKind','fieldName','fieldValue','fieldOptions','required','points','shapeKind','filled','fillColor'];
    for (const o of objects) {
        check(o && validId(o.id) && !ids.has(o.id) && pageIds.has(o.pageId) && TYPES.has(o.type), 'Invalid project object.');
        check(['x','y','pdfLeft','pdfTop'].every(k => finite(o[k],-100000,100000)) && finite(o.width,0.00001,100000) && finite(o.height,0.00001,100000), 'Invalid project object geometry.');
        for (const [key,min,max] of [['rotation',-360,360],['opacity',0,1],['fontSize',1,1000],['thickness',0,1000],['aspectRatio',0.000001,100000]]) {
            check(o[key] === undefined || finite(o[key],min,max), `Invalid project ${key}.`);
        }
        for (const key of ['bold','italic','underline','lockAspectRatio']) check(o[key] === undefined || typeof o[key] === 'boolean', `Invalid project ${key}.`);
        check(o.color === undefined || (typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color)), 'Invalid project color.');
        check(o.fontFamily === undefined || ['Noto Sans','Helvetica','Times','Courier'].includes(o.fontFamily), 'Invalid project font.');
        check(o.alignment === undefined || ['left','center','right'].includes(o.alignment), 'Invalid project alignment.');
        check(o.type !== 'text' || (typeof o.text === 'string' && o.text.length <= 10000), 'Invalid project text.');
        check(!['image','signature'].includes(o.type) || assetIds.has(o.assetId), 'Missing project image.');
        if (o.type === "shape") validateShapeObject(o);
        if (o.type === "form") validateFormObject(o);
        ids.add(o.id);
    }
    return {
        pages: pages.map(({id,sourceIndex,rotation}) => ({id,sourceIndex,rotation})),
        objects: objects.map(o => Object.fromEntries(objectKeys.filter(k => Object.hasOwn(o,k) && (k !== "points" || ["ink","shape"].includes(o.type))).map(k => [k,o[k]]))),
        assets: assets.map(({id,width,height,dataUrl}) => ({id,width,height,dataUrl,name:'project-image.png',mimeType:'image/png'})),
        activePageId: pageIds.has(activePageId) ? activePageId : pages[0].id,
    };
}
function encodeProject(sourceBytes, name, state) {
    check(Buffer.isBuffer(sourceBytes) && sourceBytes.length > 0 && sourceBytes.length <= MAX_PDF && sourceBytes.subarray(0,1024).includes('%PDF-'), 'Invalid source PDF.');
    return JSON.stringify({ format:'shifter-project', version:1, name:path.basename(name), pdf:sourceBytes.toString('base64'), ...validateState(state) });
}
function decodeProject(text) {
    const value = JSON.parse(text);
    check(value && value.format === 'shifter-project' && value.version === 1, 'Unsupported Shifter project version.');
    check(typeof value.name === 'string' && value.name.length <= 255, 'Invalid project document name.');
    const bytes = decode(value.pdf, MAX_PDF);
    check(bytes.subarray(0,1024).includes('%PDF-'), 'Invalid source PDF.');
    return { bytes, name:path.basename(value.name), state:validateState(value) };
}
async function readProject(filePath) {
    const handle = await fs.open(filePath,'r');
    try {
        const stats = await handle.stat();
        check(stats.isFile() && stats.size <= MAX_PROJECT, 'Project exceeds the 250 MB limit.');
        const buffer = Buffer.alloc(stats.size + 1);
        let offset = 0;
        while (offset < buffer.length) {
            const {bytesRead} = await handle.read(buffer,offset,buffer.length-offset,null);
            if (!bytesRead) break;
            offset += bytesRead;
        }
        check(offset === stats.size, 'Project changed while reading.');
        return { ...decodeProject(buffer.toString('utf8',0,offset)), fingerprint: fingerprint(buffer.subarray(0,offset)) };
    } finally { await handle.close(); }
}
async function writeProject(filePath, sourceBytes, name, state) {
    const text = encodeProject(sourceBytes,name,state);
    check(Buffer.byteLength(text) <= MAX_PROJECT, 'Project exceeds the 250 MB limit.');
    const handle = await fs.open(filePath,'wx');
    try { await handle.writeFile(text,'utf8'); await handle.close(); }
    catch (error) { await handle.close().catch(()=>{}); await fs.unlink(filePath).catch(()=>{}); throw error; }
    return {path:filePath, fingerprint:fingerprint(text)};
}

// Only replace a project previously opened or saved by this session.
async function replaceProject(filePath, sourceBytes, name, state, expectedFingerprint) {
    check(typeof expectedFingerprint === 'string' && /^[a-f0-9]{64}$/.test(expectedFingerprint), 'Missing project revision. Use Save As.');
    const text = encodeProject(sourceBytes,name,state);
    check(Buffer.byteLength(text) <= MAX_PROJECT, 'Project exceeds the 250 MB limit.');
    const temporary = path.join(path.dirname(filePath), `.shifter-${randomUUID()}.tmp`);
    const handle = await fs.open(temporary,'wx',0o600);
    try {
        await handle.writeFile(text,'utf8');
        await handle.sync();
        await handle.close();
        const stat = await fs.lstat(filePath);
        check(stat.isFile() && !stat.isSymbolicLink(), 'Project destination changed. Use Save As.');
        const current = await readProject(filePath);
        check(current.fingerprint === expectedFingerprint, 'Project was modified outside Shifter. Use Save As.');
        await fs.rename(temporary,filePath);
        return {path:filePath, fingerprint:fingerprint(text)};
    } finally {
        await handle.close().catch(()=>{});
        await fs.unlink(temporary).catch(()=>{});
    }
}
module.exports = { encodeProject, decodeProject, readProject, writeProject, replaceProject };
